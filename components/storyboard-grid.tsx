'use client';

import { Scene } from '@/lib/db/schemas';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { Image as ImageIcon, Loader2 } from 'lucide-react';

interface StoryboardGridProps {
  scenes: Scene[];
  isLoading?: boolean;
  onSceneClick?: (scene: Scene) => void;
}

export function StoryboardGrid({ scenes, onSceneClick }: StoryboardGridProps) {
  const [selectedSceneIndex, setSelectedSceneIndex] = useState<number | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const selectedScene = selectedSceneIndex !== null ? scenes[selectedSceneIndex] : null;

  if (scenes.length === 0) {
    return (
      <Card className="p-8 text-center bg-slate-50 border-dashed border-2 border-slate-300">
        <p className="text-slate-500 text-sm">No scenes with keyframes yet.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center cursor-pointer"
          onClick={() => setLightboxImage(null)}
        >
          <img
            src={lightboxImage}
            alt="Keyframe lightbox"
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scenes.map((scene, idx) => {
          const isGenerating = scene.keyframeStatus === 'generating';
          const isFailed = scene.keyframeStatus === 'failed';
          
          return (
            <Card
              key={scene.sceneIndex}
              onClick={() => {
                setSelectedSceneIndex(idx);
                onSceneClick?.(scene);
              }}
              className={`overflow-hidden cursor-pointer transition-all border-2 ${
                selectedSceneIndex === idx
                  ? 'border-blue-500 ring-2 ring-blue-200'
                  : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              <div className="aspect-video bg-slate-100 relative group">
                {scene.keyframeUrl ? (
                  <>
                    <img
                      src={scene.keyframeUrl}
                      alt={scene.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage(scene.keyframeUrl!);
                      }}
                    >
                      <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
                        <ImageIcon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </>
                ) : isGenerating ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-blue-50">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
                    <span className="text-xs font-medium text-blue-600">Generating...</span>
                  </div>
                ) : isFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 text-red-500">
                      <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                      <span className="text-xs font-medium">Generation Failed</span>
                    </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                    <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                    <span className="text-xs font-medium uppercase tracking-tighter">In Queue</span>
                  </div>
                )}
              </div>

              {/* Card Info */}
              <div className="p-3">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-semibold text-sm text-slate-900 line-clamp-1">
                    Scene {scene.sceneIndex}
                  </h3>
                  {scene.keyframeUrl && (
                    <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100 border-none px-1.5 py-0">
                      Ready
                    </Badge>
                  )}
                  {isGenerating && (
                    <Badge variant="outline" className="text-blue-600 border-blue-200 animate-pulse">
                      Running
                    </Badge>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 line-clamp-1 uppercase font-bold tracking-tight">{scene.title}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Detailed View */}
      {selectedScene && (
        <Card className="p-6 bg-white border-blue-200 border-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Keyframe Image */}
            <div className="lg:col-span-1">
              {selectedScene.keyframeUrl ? (
                <img
                  src={selectedScene.keyframeUrl}
                  alt={selectedScene.title}
                  className="w-full rounded-lg border border-slate-200 cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setLightboxImage(selectedScene.keyframeUrl!)}
                />
              ) : (
                <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                  <ImageIcon className="w-12 h-12 opacity-30" />
                </div>
              )}
            </div>

            {/* Scene Details */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-1">
                  Scene {selectedScene.sceneIndex}: {selectedScene.title}
                </h2>
                <p className="text-slate-600 text-sm">{selectedScene.description}</p>
              </div>

              {selectedScene.cinematography && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-xs font-semibold text-blue-900 uppercase mb-1">Cinematography</p>
                  <p className="text-sm text-blue-800">{selectedScene.cinematography}</p>
                </div>
              )}

              {selectedScene.emotions && selectedScene.emotions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-900 uppercase mb-2">Emotions</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedScene.emotions.map((emotion, idx) => (
                      <Badge key={idx} variant="secondary">
                        {emotion}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedScene.keyframePrompt && (
                <div>
                  <p className="text-xs font-semibold text-slate-900 uppercase mb-2">Image Prompt</p>
                  <p className="text-sm text-slate-600 italic">{selectedScene.keyframePrompt}</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
