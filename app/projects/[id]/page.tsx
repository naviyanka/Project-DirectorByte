'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getProjectAction } from '@/app/projects/actions';
import { generateAllKeyframesAction } from '@/app/projects/[id]/video-actions';
import { Project, Scene } from '@/lib/db/schemas';
import { StoryInputForm } from '@/components/story-input-form';
import { SceneViewer } from '@/components/scene-viewer';
import { Sparkles, Wand2 } from 'lucide-react';

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);

  const loadProject = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const result = await getProjectAction(projectId);

      if (result.error) {
        setError(result.error);
      } else {
        setProject(result.project);
        setScenes(result.scenes);
      }
    } catch (err) {
      if (!silent) setError('Failed to load project');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [projectId]);

  // Polling for updates if generations are in progress
  useEffect(() => {
    const needsPoll = scenes.some(s => s.videoStatus === 'pending' || !s.keyframeUrl && s.videoStatus === 'generating');
    
    if (needsPoll) {
      const timer = setInterval(() => {
        loadProject(true);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [scenes]);

  const handleBatchKeyframe = async () => {
    setBatchLoading(true);
    try {
      await generateAllKeyframesAction(projectId);
      await loadProject(true);
    } catch (e) {
      console.error(e);
    } finally {
      setBatchLoading(false);
    }
  };

  const handleGenerationStart = () => {
    setRefreshing(true);
  };

  const handleGenerationComplete = async () => {
    await loadProject();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-slate-400">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping"></div>
            <span className="font-black uppercase tracking-widest text-xs">Entering Studio...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-slate-950 p-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/projects" className="flex items-center gap-2 text-blue-400 hover:opacity-80 mb-4 font-bold">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <Card className="p-12 bg-slate-900 border-red-500/20 text-center">
            <p className="text-red-400 font-bold">{error || 'Project not found'}</p>
          </Card>
        </div>
      </div>
    );
  }

  const missingKeyframes = scenes.filter(s => !s.keyframeUrl).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 transition-colors duration-300">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <Link href="/projects" className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 mb-4 transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-widest">Back to Projects</span>
            </Link>
            
            {scenes.length > 0 && missingKeyframes > 0 && (
               <Button 
                onClick={handleBatchKeyframe}
                disabled={batchLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-[10px] px-6 h-10 shadow-xl shadow-blue-500/20 gap-2"
               >
                 {batchLoading ? (
                   <span className="animate-pulse">Initializing AI...</span>
                 ) : (
                   <>
                     <Wand2 className="w-3 h-3" />
                     Generate All Visuals ({missingKeyframes})
                   </>
                 )}
               </Button>
            )}
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{project.title}</h1>
              <div className="flex items-center gap-4 mt-2">
                <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest px-3 bg-slate-100 dark:bg-slate-900">
                  {project.targetDuration / 60} Minute Film
                </Badge>
                <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest px-3 bg-slate-100 dark:bg-slate-900 text-blue-600 dark:text-blue-400">
                  {scenes.length} Scenes
                </Badge>
              </div>
            </div>
            <Badge
              className={`capitalize px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest ${
                project.status === 'story-generated' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : ''
              }`}
            >
              {project.status.replace('-', ' ')}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar: Story Input */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-6">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-4 px-2">Generation</h2>
              <StoryInputForm
                projectId={projectId}
                isLoading={refreshing}
                onGenerationStart={handleGenerationStart}
                onGenerationComplete={handleGenerationComplete}
              />

              {/* Phase Navigation */}
              <div className="mt-8 space-y-3 px-2">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-4">Studio Pipeline</h3>
                <Link href={`/projects/${projectId}`}>
                  <Button variant="outline" className="w-full justify-start text-[10px] h-10 font-bold uppercase tracking-widest border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    Phase 1: Storyboard
                  </Button>
                </Link>
                {scenes.length > 0 && (
                  <Link href={`/projects/${projectId}/video`}>
                    <Button variant="outline" className="w-full justify-start text-[10px] h-10 font-bold uppercase tracking-widest border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      Phase 2: Video Lab
                    </Button>
                  </Link>
                )}
                {scenes.filter((s) => s.videoUrl).length > 0 && (
                  <Link href={`/projects/${projectId}/approve`}>
                    <Button variant="outline" className="w-full justify-start text-[10px] h-10 font-bold uppercase tracking-widest border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      Phase 3: Review Desk
                    </Button>
                  </Link>
                )}
                {scenes.filter((s) => s.approvalStatus === 'approved').length > 0 && (
                  <Link href={`/projects/${projectId}/assemble`}>
                    <Button variant="outline" className="w-full justify-start text-[10px] h-10 font-bold uppercase tracking-widest border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      Phase 4: Assembly
                    </Button>
                  </Link>
                )}
              </div>

              {/* Original Story */}
              {project.originalStory && (
                <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm group">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Original Concept</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-6 leading-relaxed group-hover:line-clamp-none transition-all">
                    {project.originalStory}
                  </p>
                </Card>
              )}
            </div>
          </div>

          {/* Right Content: Scenes or Story Expansion */}
          <div className="lg:col-span-3">
            {scenes.length > 0 ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="mb-8 px-2">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-2">Expanded Narrative</h2>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">
                    Your film has been broken into <span className="text-blue-600">{scenes.length} cinematic scenes</span>
                  </p>
                </div>
                <SceneViewer scenes={scenes} isLoading={refreshing} />
              </div>
            ) : (
              <Card className="p-16 bg-white dark:bg-slate-900 text-center border-dashed border-2 border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="max-w-md mx-auto">
                  <Sparkles className="w-12 h-12 text-blue-600 mx-auto mb-6 opacity-20" />
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Scenes Yet</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm mb-8 leading-relaxed">
                    Start by describing your vision in the form. Our AI will expand your narrative
                    into detailed scene descriptions with cinematic direction.
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                    AI Brain is standby
                  </p>
                </div>
              </Card>
            )}

            {/* Story Expansion Display */}
            {project.storyExpansion && (
              <Card className="mt-12 p-8 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 group-hover:w-2 transition-all" />
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-6">Full Expanded Story</h3>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300 text-sm italic">
                    {project.storyExpansion}
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
