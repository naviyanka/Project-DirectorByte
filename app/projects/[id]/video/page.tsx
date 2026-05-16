'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { getProjectAction } from '@/app/projects/actions';
import { generateSingleVideoAction, markScenesAsGeneratingAction, resetScenesStatusAction, generateVideosAction } from '../video-actions';
import { Project, Scene } from '@/lib/db/schemas';
import { VideoPlayer } from '@/components/video-player';

export default function VideoPage() {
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
    // Background polling for status updates
    const interval = setInterval(loadProject, 5000);
    return () => clearInterval(interval);
  }, [projectId]);

  const handleGenerateVideos = async () => {
    if (!project || scenes.length === 0) return;
    
    setGenerating(true);
    setError(null);

    try {
      const pendingScenes = scenes.filter(s => !s.videoUrl);
      const sceneIds = pendingScenes.map(s => s.id!);

      if (sceneIds.length === 0) {
        setGenerating(false);
        return;
      }

      // 1. Mark all as generating in the UI immediately
      await markScenesAsGeneratingAction(projectId, sceneIds);
      await loadProject(); 

      // 2. Trigger high-speed parallel production (orchestrated on server)
      console.log(`[v0] Launching high-speed production for ${sceneIds.length} scenes`);
      const result = await generateVideosAction(projectId);
      
      if (!result.success) {
          setError(result.error || 'Failed production');
      }

    } catch (err) {
      setError('An error occurred while generating videos');
      console.error('[v0] Error:', err);
    } finally {
      setGenerating(false);
      await loadProject();
    }
  };

  const videosGenerated = scenes.filter((s) => s.videoUrl).length;
  const videosGenerating = scenes.filter((s) => s.videoStatus === 'generating').length;
  const videosRemaining = scenes.length - videosGenerated - videosGenerating;

  if (loading && !project) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading your project...</p>
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card className="p-8 text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </Card>
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link href={`/projects/${projectId}`} className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-widest">Back to Project</span>
          </Link>
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Video Lab</h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm">{project.title}</p>
            </div>
            <div className="flex gap-2">
                 <Badge variant="outline" className="bg-white dark:bg-slate-900 px-3 py-1 text-[10px] font-black tracking-widest uppercase">{scenes.length} Scenes</Badge>
                 <Badge variant="secondary" className="bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20 px-3 py-1 text-[10px] font-black tracking-widest uppercase">{videosGenerated} Ready</Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Progress Overview */}
        <Card className="p-8 bg-white dark:bg-slate-900 mb-12 shadow-xl border-slate-200 dark:border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="flex-1">
                <div className="flex items-center justify-between mb-3 px-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Global Progress</span>
                    <span className="text-lg font-black text-blue-600 dark:text-blue-400">{Math.round((videosGenerated / scenes.length) * 100)}%</span>
                </div>
                <div className="w-full h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner p-1">
                    <div 
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(37,99,235,0.3)]" 
                        style={{ width: `${(videosGenerated / scenes.length) * 100}%` }}
                    />
                </div>
            </div>
            
            <div className="flex gap-3">
                {videosGenerating > 0 && !generating && (
                    <Button
                        variant="outline"
                        onClick={async () => {
                            const stuckIds = scenes.filter(s => s.videoStatus === 'generating').map(s => s.id!);
                            await resetScenesStatusAction(projectId, stuckIds);
                            await loadProject();
                        }}
                        className="border-slate-200 dark:border-slate-800 font-bold px-6"
                    >
                        Reset Stuck Jobs
                    </Button>
                )}
                <Button
                    onClick={handleGenerateVideos}
                    disabled={generating || (videosGenerated === scenes.length)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-6 text-lg rounded-xl shadow-xl shadow-blue-500/20 transition-transform active:scale-95"
                >
                    {generating ? (
                        <span className="flex items-center gap-3">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Rendering Scenes...
                        </span>
                    ) : (
                        videosGenerating > 0 ? 'Resume Rendering' : 'Generate Full Video'
                    )}
                </Button>
            </div>
          </div>
        </Card>

        {/* Video Player & Status */}
        <div className="grid grid-cols-1 gap-8">
          <VideoPlayer projectId={projectId} scenes={scenes} />
        </div>
      </div>
    </div>
  );
}
