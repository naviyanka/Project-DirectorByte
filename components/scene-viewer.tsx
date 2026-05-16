'use client';

import { useState } from 'react';
import { Scene } from '@/lib/db/schemas';
import { SceneCard } from './scene-card';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Sparkles } from 'lucide-react';

interface SceneViewerProps {
  scenes: Scene[];
  isLoading?: boolean;
}

export function SceneViewer({ scenes, isLoading = false }: SceneViewerProps) {
  const [selectedSceneIndex, setSelectedSceneIndex] = useState<number | null>(
    scenes.length > 0 ? 0 : null
  );

  const selectedScene = selectedSceneIndex !== null ? scenes[selectedSceneIndex] : null;
  const totalDuration = scenes.reduce((sum, scene) => sum + scene.duration, 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-slate-600">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
            <span>Loading scenes...</span>
          </div>
        </div>
      </div>
    );
  }

  if (scenes.length === 0) {
    return (
      <Card className="p-8 text-center bg-slate-50 border-dashed border-2 border-slate-300">
        <p className="text-slate-500 text-sm">
          No scenes yet. Generate a story to create cinematic scenes.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 transition-all duration-500">
      {/* Left: Scene Cards List */}
      <div className="lg:col-span-1">
        <div className="space-y-4">
          <div className="px-1 py-1">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-3">
              Scene List
            </h2>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-full w-fit">
              <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              <span>{totalDuration}s duration</span>
            </div>
          </div>

          <div className="space-y-3 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
            {scenes.map((scene, idx) => (
              <div key={scene.sceneIndex} onClick={() => setSelectedSceneIndex(idx)} className="cursor-pointer">
                <SceneCard scene={scene} isSelected={selectedSceneIndex === idx} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Detailed Scene View */}
      <div className="lg:col-span-2">
        {selectedScene ? (
          <Card className="p-8 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xl relative overflow-hidden transition-all duration-300">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] dark:opacity-[0.07] pointer-events-none">
                <Sparkles className="w-32 h-32 text-blue-600" />
            </div>
            
            <div className="space-y-8 relative z-10">
              {/* Header */}
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <Badge variant="outline" className="mb-3 text-[10px] font-black tracking-[0.2em] uppercase px-3 py-1 border-slate-200 dark:border-slate-700">
                      Scene {selectedScene.sceneIndex} of {scenes.length}
                    </Badge>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                      {selectedScene.title}
                    </h1>
                  </div>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-2 gap-8 py-6 border-y border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Duration
                  </p>
                  <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                    {selectedScene.duration}s
                  </p>
                </div>
                {selectedScene.emotions && selectedScene.emotions.length > 0 && (
                  <div>
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                      Emotional Tone
                    </p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      {selectedScene.emotions.map((emotion, idx) => (
                        <Badge key={idx} variant="secondary" className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-none px-3">
                          {emotion}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h2 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Narrative Arc</h2>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm italic">
                  {selectedScene.description}
                </p>
              </div>

              {/* Cinematography */}
              {selectedScene.cinematography && (
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-start gap-4">
                    <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="text-xs font-black text-blue-900 dark:text-blue-300 uppercase tracking-widest mb-2">
                        Cinematography Notes
                      </h3>
                      <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed font-medium">
                        {selectedScene.cinematography}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Keyframe Preview (Phase 2) */}
              {selectedScene.keyframeUrl && (
                <div className="animate-in zoom-in-95 duration-500">
                  <h3 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 text-center">Visual Anchor</h3>
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl group">
                    <img
                        src={selectedScene.keyframeUrl}
                        alt={selectedScene.title}
                        className="w-full transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              )}

              {/* Navigation */}
              <div className="flex gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => {
                    if (selectedSceneIndex && selectedSceneIndex > 0) {
                      setSelectedSceneIndex(selectedSceneIndex - 1);
                    }
                  }}
                  disabled={selectedSceneIndex === 0}
                  className="flex-1 py-3 px-6 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  Previous
                </button>
                <button
                  onClick={() => {
                    if (selectedSceneIndex !== null && selectedSceneIndex < scenes.length - 1) {
                      setSelectedSceneIndex(selectedSceneIndex + 1);
                    }
                  }}
                  disabled={selectedSceneIndex === scenes.length - 1}
                  className="flex-1 py-3 px-6 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  Next Scene
                </button>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-16 text-center bg-slate-100 dark:bg-slate-900/50 border-dashed border-2 border-slate-200 dark:border-slate-800 rounded-2xl">
            <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-xs">Select a scene to reveal details</p>
          </Card>
        )}
      </div>
    </div>
  );
}
