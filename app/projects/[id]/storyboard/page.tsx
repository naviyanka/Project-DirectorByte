'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { getProjectAction } from '@/app/projects/actions';
import { generateSingleKeyframeAction, markScenesAsGeneratingKeyframesAction } from '../keyframe-actions';
import { Project, Scene } from '@/lib/db/schemas';
import { StoryboardGrid } from '@/components/storyboard-grid';

export default function StoryboardPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProject = async () => {
    try {
      const result = await getProjectAction(projectId);

      if (result.error) {
        setError(result.error);
      } else {
        setProject(result.project);
        setScenes(result.scenes);
      }
    } catch (err) {
      setError('Failed to load project');
      console.error('[v0] Error:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadProject();
      setLoading(false);
    };
    init();
  }, [projectId]);

  useEffect(() => {
    const interval = setInterval(loadProject, 5000);
    return () => clearInterval(interval);
  }, [projectId]);

  const handleGenerateKeyframes = async () => {
    if (!project || scenes.length === 0) return;
    
    setGenerating(true);
    setError(null);

    try {
      const pendingScenes = scenes.filter((s) => !s.keyframeUrl);
      const sceneIds = pendingScenes.map((s) => s.id!);

      if (sceneIds.length === 0) {
        setGenerating(false);
        return;
      }

      // 1. Mark as generating
      await markScenesAsGeneratingKeyframesAction(projectId, sceneIds);
      await loadProject();

      // 2. Generate one by one sequentially
      for (const sceneId of sceneIds) {
        console.log(`[v0] Queue: Generating keyframe for ${sceneId}`);
        await generateSingleKeyframeAction(projectId, sceneId);
        await loadProject();
      }

    } catch (err) {
      setError('An error occurred while generating keyframes');
      console.error('[v0] Error:', err);
    } finally {
      setGenerating(false);
    }
  };

  const keyframesGenerated = scenes.filter((s) => s.keyframeUrl).length;
  const keyframesGenerating = scenes.filter((s) => s.keyframeStatus === 'generating').length;
  const keyframesRemaining = scenes.length - keyframesGenerated - keyframesGenerating;

  if (loading && !project) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading storyboard...</p>
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link href={`/projects/${projectId}`} className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Project
          </Link>
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Storyboard</h1>
              <p className="text-slate-600 mt-1">{project.title}</p>
            </div>
            <div className="flex gap-2">
                 <Badge variant="outline" className="bg-white">{scenes.length} Scenes</Badge>
                 <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">{keyframesGenerated} Ready</Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Progress Overview */}
        <Card className="p-6 bg-white mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">Generation Progress</span>
                    <span className="text-sm font-bold text-slate-900">{Math.round((keyframesGenerated / scenes.length) * 100)}%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-blue-600 transition-all duration-500" 
                        style={{ width: `${(keyframesGenerated / scenes.length) * 100}%` }}
                    />
                </div>
            </div>
            
            <Button
                onClick={handleGenerateKeyframes}
                disabled={generating || keyframesRemaining === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white min-w-[200px]"
            >
                {generating ? (
                    <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating...
                    </span>
                ) : (
                    'Generate Keyframes'
                )}
            </Button>
          </div>
        </Card>

        {/* Storyboard Grid */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Scenes & Keyframes</h2>
          <StoryboardGrid scenes={scenes} isLoading={generating} />
        </div>

        {/* Next Steps */}
        {keyframesGenerated === scenes.length && scenes.length > 0 && (
          <Card className="mt-12 p-6 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">Ready for Video Generation</h3>
            <p className="text-blue-800 text-sm mb-4">
              All keyframes are ready. You can now proceed to generate the final video clips.
            </p>
            <Link href={`/projects/${projectId}/video`}>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-medium">
                Generate Videos
              </Button>
            </Link>
          </Card>
        )}
      </div>
    </div>
  );
}
