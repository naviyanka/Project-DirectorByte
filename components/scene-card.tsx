'use client';

import { Scene } from '@/lib/db/schemas';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Sparkles } from 'lucide-react';

interface SceneCardProps {
  scene: Scene;
  isSelected?: boolean;
  onClick?: () => void;
}

export function SceneCard({ scene, isSelected = false, onClick }: SceneCardProps) {
  return (
    <Card
      onClick={onClick}
      className={`p-4 cursor-pointer transition-all border-2 duration-300 rounded-xl ${
        isSelected
          ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-500/10 shadow-lg shadow-blue-500/5'
          : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md'
      }`}
    >
      <div className="space-y-4">
        {/* Scene Index and Title */}
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className={`font-black text-xs leading-snug tracking-tight transition-colors ${
              isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'
            }`}>
              Scene {scene.sceneIndex}: {scene.title}
            </h3>
            {scene.videoStatus && (
              <Badge
                variant={
                  scene.videoStatus === 'completed'
                    ? 'default'
                    : scene.videoStatus === 'failed'
                      ? 'destructive'
                      : 'outline'
                }
                className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex-shrink-0"
              >
                {scene.videoStatus === 'completed'
                  ? 'Ready'
                  : scene.videoStatus === 'generating'
                    ? 'Rendering'
                    : 'Wait'}
              </Badge>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed italic">
          {scene.description}
        </p>

        {/* Duration and emotions */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500">
            <Clock className="w-3 h-3" />
            <span>{scene.duration}s</span>
          </div>
          {scene.emotions && scene.emotions.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {scene.emotions.slice(0, 2).map((emotion, idx) => (
                <Badge key={idx} variant="secondary" className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-none px-2 py-0">
                  {emotion}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Cinematography hint */}
        {scene.cinematography && (
          <div className="flex items-start gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
            <Sparkles className="w-3 h-3 mt-0.5 text-blue-500 flex-shrink-0" />
            <p className="line-clamp-1">{scene.cinematography}</p>
          </div>
        )}

        {/* Approval status badge */}
        {scene.approvalStatus && scene.approvalStatus !== 'pending' && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <Badge
              variant={scene.approvalStatus === 'approved' ? 'default' : 'outline'}
              className={`text-[9px] font-black uppercase tracking-[0.1em] px-3 py-1 rounded-full ${
                scene.approvalStatus === 'approved' 
                  ? 'bg-green-600 text-white border-none' 
                  : 'text-amber-600 border-amber-200 dark:border-amber-500/20'
              }`}
            >
              {scene.approvalStatus === 'approved' ? 'Locked' : 'Revision'}
            </Badge>
          </div>
        )}
      </div>
    </Card>
  );
}
