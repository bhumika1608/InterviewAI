from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.interviews.models import InterviewQuestion, InterviewSession
from apps.resumes.models import ResumeProfile


class MiniInterviewTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username='practice-test',
            password='strong-pass-123',
        )
        self.resume = ResumeProfile.objects.create(
            user=self.user,
            file_name='resume.txt',
            file_type='text',
            raw_text='Built a sales dashboard and analyzed customer engagement data.',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    @patch('apps.practice.views.prepare_resume_interview')
    def test_start_mini_interview_creates_three_domain_questions(self, prepare_interview):
        prepare_interview.return_value = (
            {'profile': 'Data analyst'},
            [
                'How did you measure customer engagement?',
                'How would you validate a sales dashboard metric?',
                'Which analysis would you add to the dashboard?',
            ],
        )

        response = self.client.post(
            '/api/practice/mini-interviews/',
            {'topic': 'Data analytics'},
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['topic'], 'Data analytics')
        self.assertEqual(response.data['title'], 'Data analytics mini interview')
        self.assertEqual(len(response.data['questions']), 3)
        self.assertEqual(InterviewSession.objects.count(), 1)
        self.assertEqual(InterviewQuestion.objects.count(), 3)
        session = InterviewSession.objects.get()
        self.assertEqual(session.resume, self.resume)
        self.assertEqual(session.status, 'in_progress')
        prepare_interview.assert_called_once_with(
            self.resume.raw_text,
            count=3,
            domain='Data analytics',
        )

    @patch('apps.practice.views.prepare_resume_interview')
    def test_start_mini_interview_requires_user_resume(self, prepare_interview):
        self.resume.delete()

        response = self.client.post(
            '/api/practice/mini-interviews/',
            {'topic': 'Data analytics'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('resume', response.data['detail'].lower())
        prepare_interview.assert_not_called()
