'use client';

import { Scene } from '@/lib/db/schemas';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Play, Volume2, Maximize2, RefreshCw, Image as ImageIcon, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { regenerateSingleKeyframeAction, regenerateSingleVideoAction } from '@/app/projects/[id]/video-actions';

interface VideoPlayerProps {
  projectId: string;
  scenes: Scene[];
  onSceneSelect?: (scene: Scene) => void;
}

export function VideoPlayer({ projectId, scenes, onSceneSelect }: VideoPlayerProps) {
  const [selectedSceneIndex, setSelectedSceneIndex] = useState<number | null>(
    scenes.findIndex((s) => s.videoUrl) !== -1 ? scenes.findIndex((s) => s.videoUrl) : 0
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [busySceneId, setBusySceneId] = useState<string | null>(null);

  const selectedScene = selectedSceneIndex !== null ? scenes[selectedSceneIndex] : null;

  const handleRegenerateKeyframe = async (e: React.MouseEvent, sceneId: string) => {
    e.stopPropagation();
    setBusySceneId(`keyframe-${sceneId}`);
    await regenerateSingleKeyframeAction(projectId, sceneId);
    setBusySceneId(null);
  };

  const handleRegenerateVideo = async (e: React.MouseEvent, sceneId: string) => {
    e.stopPropagation();
    setBusySceneId(`video-${sceneId}`);
    await regenerateSingleVideoAction(projectId, sceneId);
    setBusySceneId(null);
  };

  return (
    <div className="space-y-12 transition-all duration-500">
      {/* Player Area */}
      {selectedScene && (
        <div className={fullscreen ? 'fixed inset-0 bg-black z-50 flex items-center justify-center' : ''}>
          <Card className={fullscreen ? 'w-full h-full rounded-none' : 'w-full border-none shadow-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors duration-300'}>
            <div className="bg-black relative aspect-video flex items-center justify-center group/player">
              {selectedScene.videoUrl ? (
                <video
                  src={selectedScene.videoUrl}
                  controls
                  className="w-full h-full shadow-inner"
                  poster={selectedScene.keyframeUrl}
                />
              ) : selectedScene.keyframeUrl ? (
                <div className="relative w-full h-full">
                  <img src={selectedScene.keyframeUrl} className="w-full h-full object-contain opacity-40 blur-[2px]" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center">
                    <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center mb-6 border border-white/20">
                        <Play className="w-8 h-8 opacity-40 fill-white ml-1" />
                    </div>
                    <h3 className="text-xl font-black uppercase tracking-[0.2em]">Video Processing</h3>
                    <p className="text-sm text-slate-400 mt-2 font-medium">Render this scene to reveal the motion</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-500">
                  <ImageIcon className="w-16 h-16 opacity-10 mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Awaiting Visual Assets</p>
                </div>
              )}
              
              {selectedScene.videoUrl && (
                <button
                  onClick={() => setFullscreen(!fullscreen)}
                  className="absolute bottom-6 right-6 p-3 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-black transition-all shadow-xl opacity-0 group-hover/player:opacity-100"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Video Info & Controls */}
            <div className="p-10">
              <div className="flex flex-col lg:flex-row items-start justify-between gap-10">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest px-4 py-1 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                      Scene {selectedScene.sceneIndex}
                    </Badge>
                    {selectedScene.videoStatus === 'generating' && (
                      <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 flex gap-2 items-center px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Rendering...
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                    {selectedScene.title}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-lg leading-relaxed italic max-w-3xl">{selectedScene.description}</p>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto">
                  <Button 
                    variant="outline" 
                    size="lg" 
                    className="flex gap-3 font-bold border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 h-12"
                    disabled={busySceneId === `keyframe-${selectedScene.id}`}
                    onClick={(e) => handleRegenerateKeyframe(e, selectedScene.id!)}
                  >
                    {busySceneId === `keyframe-${selectedScene.id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4 text-blue-600" />}
                    Regenerate Keyframe
                  </Button>
                  <Button 
                    variant="default" 
                    size="lg" 
                    className="bg-blue-600 hover:bg-blue-700 text-white flex gap-3 font-black px-8 h-14 rounded-xl shadow-xl shadow-blue-500/20"
                    disabled={busySceneId === `video-${selectedScene.id}`}
                    onClick={(e) => handleRegenerateVideo(e, selectedScene.id!)}
                  >
                    {busySceneId === `video-${selectedScene.id}` ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                    {selectedScene.videoUrl ? 'Re-Render Video' : 'Render Motion'}
                  </Button>
                </div>
              </div>

              {selectedScene.videoError && (
                <div className="mt-8 p-5 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-2xl flex items-start gap-4 text-red-700 dark:text-red-400">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-black uppercase tracking-widest mb-1">Rendering Error</p>
                    <p className="text-sm font-medium opacity-90 leading-relaxed">{selectedScene.videoError}</p>
                  </div>
                </div>
              )}

              {selectedScene.motionPrompt && (
                <div className="mt-12 p-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-inner relative group/prompt">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">AI Motion Vector</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed font-medium">"{selectedScene.motionPrompt}"</p>
                  <div className="absolute right-4 top-4 opacity-10 group-hover/prompt:opacity-30 transition-opacity">
                    <Sparkles className="w-8 h-8 text-blue-600" />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Scene List */}
      <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
        <div className="flex items-center justify-between mb-6 px-2">
          <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">Film Timeline</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded-full">{scenes.length} Scenes Total</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {scenes.map((scene, idx) => (
            <Card
              key={scene.id}
              onClick={() => {
                setSelectedSceneIndex(idx);
                onSceneSelect?.(scene);
              }}
              className={`overflow-hidden cursor-pointer transition-all border-2 relative group rounded-xl ${
                selectedSceneIndex === idx
                  ? 'border-blue-600 ring-8 ring-blue-600/5 shadow-2xl scale-[1.02] z-10'
                  : 'border-white dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 shadow-sm'
              }`}
            >
              <div className="aspect-video bg-slate-200 dark:bg-slate-900 relative">
                {scene.keyframeUrl ? (
                  <img
                    src={scene.keyframeUrl}
                    alt={scene.title}
                    className={`w-full h-full object-cover transition-transform duration-700 ${selectedSceneIndex === idx ? 'scale-110' : 'group-hover:scale-110'}`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                    <ImageIcon className="w-6 h-6 text-slate-300 dark:text-slate-800" />
                  </div>
                )}
                
                {scene.videoUrl && (
                  <div className="absolute top-2 right-2">
                    <Badge className="bg-black/60 backdrop-blur-md text-white border-none text-[8px] font-black tracking-widest px-1.5">HD</Badge>
                  </div>
                )}

                {scene.videoStatus === 'generating' && (
                  <div className="absolute inset-0 bg-blue-600/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                    <span className="text-[8px] font-black text-white uppercase tracking-widest">Rendering</span>
                  </div>
                )}

                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Play className="w-8 h-8 text-white fill-white scale-75 group-hover:scale-100 transition-transform duration-300" />
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className={`font-black text-[9px] uppercase tracking-widest transition-colors ${selectedSceneIndex === idx ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}>
                    Scene {scene.sceneIndex}
                  </p>
                  {scene.videoStatus === 'failed' && <AlertCircle className="w-3 h-3 text-red-500" />}
                </div>
                <p className={`text-[11px] font-black line-clamp-1 transition-colors ${selectedSceneIndex === idx ? 'text-blue-600 dark:text-white' : 'text-slate-800 dark:text-slate-300'}`}>{scene.title}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
