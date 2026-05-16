'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { generateStoryAction } from '@/app/projects/actions';
import { Sparkles, Send } from 'lucide-react';

interface StoryInputFormProps {
  projectId: string;
  isLoading?: boolean;
  onGenerationStart?: () => void;
  onGenerationComplete?: () => void;
}

export function StoryInputForm({
  projectId,
  isLoading = false,
  onGenerationStart,
  onGenerationComplete,
}: StoryInputFormProps) {
  const [story, setStory] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleGenerateStory = async () => {
    if (!story.trim()) {
      setError('Please enter a story');
      return;
    }

    setGenerating(true);
    setError(null);
    setSuccess(false);
    onGenerationStart?.();

    try {
      const result = await generateStoryAction(projectId, story);

      if (result.success) {
        setSuccess(true);
        setStory('');
        onGenerationComplete?.();
        console.log(`[v0] Generated ${result.sceneCount} scenes successfully`);
      } else {
        setError(result.error || 'Failed to generate story');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('[v0] Error:', err);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card className="p-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl overflow-hidden relative group">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 opacity-50 group-hover:opacity-100 transition-opacity" />
      
      <div className="space-y-6 relative z-10">
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">
            Brain Input
          </label>
          <textarea
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Paste your story here. It will be expanded into a screenplay with cinematic scenes..."
            className="w-full h-40 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none transition-all dark:text-white text-sm leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-600"
            disabled={generating || isLoading}
          />
          <div className="flex items-center gap-2 mt-3">
             <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
             <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
               AI Expansion Engine Active
             </p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl animate-in fade-in slide-in-from-top-2">
            <p className="text-xs text-red-700 dark:text-red-400 font-bold">{error}</p>
          </div>
        )}

        {success && (
          <div className="p-4 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-200/20 rounded-xl animate-in fade-in slide-in-from-top-2">
            <p className="text-xs text-green-700 dark:text-green-400 font-bold">
              Narrative successfully expanded into cinematic beats.
            </p>
          </div>
        )}

        <Button
          onClick={handleGenerateStory}
          disabled={generating || isLoading || !story.trim()}
          className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 group/btn"
        >
          {generating ? (
            <>
              <Spinner className="w-4 h-4" />
              Processing narrative...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 group-hover/btn:scale-125 transition-transform" />
              Generate Screenplay
              <Send className="w-3 h-3 opacity-50 group-hover/btn:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
