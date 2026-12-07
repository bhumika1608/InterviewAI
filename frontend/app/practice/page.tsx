'use client';

import { ArrowRight, BookOpen, ChevronRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch, readApiResponse } from '../../lib/api';

type RecommendedTopic = {
  name: string;
};

export default function PracticePage() {
  const router = useRouter();
  const [topics, setTopics] = useState<RecommendedTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startingTopic, setStartingTopic] = useState('');

  useEffect(() => {
    const loadPracticeData = async () => {
      try {
        const response = await apiFetch('/interviews/dashboard/');
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.detail || 'Unable to load practice recommendations.');

        const recommendations: string[] = Array.isArray(data.recommendations)
          ? data.recommendations.filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
          : [];
        setTopics(recommendations.length
          ? recommendations.map((name) => ({ name }))
          : data.total_resumes > 0
            ? [{ name: 'Resume deep dive' }]
            : []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load practice recommendations.');
      } finally {
        setLoading(false);
      }
    };

    loadPracticeData();
  }, []);

  const startMiniInterview = async (topic: RecommendedTopic) => {
    if (startingTopic) return;
    setError('');
    setStartingTopic(topic.name);

    try {
      const response = await apiFetch('/practice/mini-interviews/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.name }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.detail || 'Unable to start this mini interview.');
      localStorage.setItem('lastSessionId', String(data.session_id));
      router.push(`/interview?sessionId=${data.session_id}`);
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : 'Unable to start this mini interview.');
    } finally {
      setStartingTopic('');
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 md:px-8">
      <div className="mx-auto max-w-5xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft md:p-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-violet-600">Practice mode</p>
          <h1 className="mt-2 text-3xl font-black text-slate-900">Choose a mini interview</h1>
        </div>

        {error && <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="space-y-5">
          {loading ? (
            <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 text-slate-600">Loading your personal practice recommendations...</div>
          ) : topics.length ? topics.map((topic) => (
            <div key={topic.name} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{topic.name}</p>
                    <p className="text-sm text-slate-500">3 questions based on your saved resume</p>
                  </div>
                </div>

                <button
                  className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                  type="button"
                  onClick={() => startMiniInterview(topic)}
                  disabled={Boolean(startingTopic)}
                >
                  <Sparkles className="h-4 w-4" />
                  {startingTopic === topic.name ? 'Preparing questions...' : 'Start mini interview'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )) : (
            <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6">
              <p className="font-semibold text-slate-900">Add a resume to start personalized practice</p>
              <p className="mt-2 text-sm text-slate-600">Your mini interview will use your resume to create three focused questions.</p>
              <Link href="/interview/setup" className="btn-primary mt-5">
                Add resume <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
