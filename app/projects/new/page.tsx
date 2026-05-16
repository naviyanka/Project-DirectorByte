'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { createProjectAction } from '@/app/projects/actions';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [story, setStory] = useState('');
  const [targetDuration, setTargetDuration] = useState(60); // Default 1 min
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const durationOptions = [
    { label: '1 Min', value: 60, scenes: '~8' },
    { label: '2 Mins', value: 120, scenes: '~15' },
    { label: '5 Mins', value: 300, scenes: '~38' },
    { label: '10 Mins', value: 600, scenes: '~75' },
  ];

  const languageOptions = [
    { label: 'English', flag: '🇺🇸' },
    { label: 'Hindi', flag: '🇮🇳' },
    { label: 'Punjabi', flag: '🇮🇳' },
    { label: 'Spanish', flag: '🇪🇸' },
    { label: 'French', flag: '🇫🇷' },
    { label: 'Japanese', flag: '🇯🇵' },
  ];

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Project title is required');
      return;
    }

    if (!story.trim()) {
      setError('Story is required');
      return;
    }

    setLoading(true);

    try {
      const userId = 'demo-user';
      const result = await createProjectAction(userId, title, description, story, targetDuration, language);

      if (result.error) {
        setError(result.error);
      } else {
        router.push(`/projects/${result.id}`);
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('[v0] Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 transition-colors">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link href="/projects" className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:opacity-80 mb-4 font-bold">
            <ArrowLeft className="w-4 h-4" />
            Back to Projects
          </Link>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Start New Production</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Transform your story into a cinematic experience</p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-8 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl">
          <form onSubmit={handleCreateProject} className="space-y-8">
            {/* Title */}
            <div>
              <label className="block text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-2">
                Film Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Echoes of Tomorrow"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all dark:text-white"
                disabled={loading}
              />
            </div>

            {/* Target Duration */}
            <div>
              <label className="block text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-3">
                Target Film Length
              </label>
              <div className="grid grid-cols-4 gap-2">
                {durationOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTargetDuration(opt.value)}
                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                      targetDuration === opt.value
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="text-sm font-bold">{opt.label}</span>
                    <span className="text-[10px] opacity-60 uppercase font-black">{opt.scenes} scenes</span>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 uppercase font-bold tracking-wider">
                Note: Story expansion will automatically structure the screenplay to meet this duration.
              </p>
            </div>

            {/* Language */}
            <div>
              <label className="block text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-3">
                Production Language
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {languageOptions.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setLanguage(opt.label)}
                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                      language === opt.label
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xl">{opt.flag}</span>
                    <span className="text-[10px] font-black uppercase tracking-tighter truncate w-full text-center">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Story */}
            <div>
              <label className="block text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-2">
                Screenplay / Story Prompt *
              </label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Describe your film's plot, characters, and setting in detail..."
                className="w-full h-48 px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none transition-all dark:text-white"
                disabled={loading}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl">
                <p className="text-sm text-red-700 dark:text-red-400 font-bold">{error}</p>
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Link href="/projects" className="flex-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-14 font-black uppercase tracking-widest text-xs border-2"
                  disabled={loading}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={loading || !title.trim() || !story.trim()}
                className="flex-[2] h-14 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20"
              >
                {loading ? 'Initializing Studio...' : 'Launch Production'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Help Text */}
        <Card className="mt-8 p-6 bg-blue-50 dark:bg-blue-500/5 border border-blue-200 dark:border-blue-500/20">
          <h3 className="font-bold text-blue-900 dark:text-blue-400 mb-3 flex items-center gap-2">
            <span className="text-lg">💡</span> Tips for Best Results
          </h3>
          <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-300/80">
            <li>• Include sensory details: describe what characters see, hear, and feel</li>
            <li>• Establish clear scene transitions and settings</li>
            <li>• Include dialogue for important character moments</li>
            <li>• Be specific about visual style and mood you want to convey</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
