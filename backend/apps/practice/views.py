from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.decorators import permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.ai.services import AIServiceError, prepare_resume_interview
from apps.interviews.models import InterviewQuestion, InterviewSession
from apps.resumes.models import ResumeProfile


@api_view(['GET'])
def practice_health(request):
    return Response({'status': 'ok', 'service': 'practice'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_mini_interview(request):
    topic_value = request.data.get('topic')
    if not isinstance(topic_value, str) or not topic_value.strip():
        return Response({'detail': 'Choose a practice topic to start a mini interview.'}, status=400)
    topic = topic_value.strip()
    if len(topic) > 200:
        return Response({'detail': 'Practice topic must be 200 characters or fewer.'}, status=400)

    resume = ResumeProfile.objects.filter(user=request.user).first()
    if resume is None or not resume.raw_text.strip():
        return Response({'detail': 'Add a readable resume before starting a personalized mini interview.'}, status=400)

    try:
        analysis, questions = prepare_resume_interview(resume.raw_text, count=3, domain=topic)
    except AIServiceError as error:
        return Response({'detail': str(error)}, status=503)

    with transaction.atomic():
        session = InterviewSession.objects.create(
            user=request.user,
            resume=resume,
            title=f'{topic} mini interview',
            role=analysis['profile'],
            interview_type='resume_based',
            status='in_progress',
            mode='voice_camera',
            duration_minutes=10,
        )
        created_questions = [
            InterviewQuestion.objects.create(
                session=session,
                question_text=question,
                question_order=index,
            )
            for index, question in enumerate(questions, start=1)
        ]

    return Response({
        'session_id': session.id,
        'title': session.title,
        'role': session.role,
        'mode': session.mode,
        'topic': topic,
        'questions': [
            {
                'id': question.id,
                'question_text': question.question_text,
                'question_order': question.question_order,
            }
            for question in created_questions
        ],
    }, status=201)
