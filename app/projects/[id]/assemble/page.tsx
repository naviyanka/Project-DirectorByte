'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, Play, Music, Mic, 
  Settings2, Download, Sparkles, Loader2,
  CheckCircle, AlertCircle, Headphones, Square
} from 'lucide-react';
import Link from 'next/link';
import { getProjectAction } from '@/app/projects/actions';
import { generateSceneVoiceoverAction, exportFinalFilmAction, getExportStatusAction } from '../video-actions';
import { Project, Scene } from '@/lib/db/schemas';
import { Progress } from '@/components/ui/progress';

export default function AssemblePage() {
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedVibe, setSelectedVibe] = useState('Orchestral Drama');
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProject = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const result = await getProjectAction(projectId);
      if (result.error) {
        setError(result.error);
      } else {
        setProject(result.project);
        setScenes(result.scenes.filter(s => s.approvalStatus === 'approved'));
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

  // Polling for Export Progress
  useEffect(() => {
    if (project?.exportStatus === 'exporting') {
      const timer = setInterval(() => {
        handleCheckStatus(true);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [project?.exportStatus]);

  const handleCheckStatus = async (silent = false) => {
    try {
      await getExportStatusAction(projectId);
      await loadProject(silent);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateVoiceover = async (sceneId: string) => {
    setBusyId(sceneId);
    try {
      await generateSceneVoiceoverAction(projectId, sceneId);
      await loadProject();
    } catch (err) {
      console.error('[v0] Voiceover failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerateAllVoiceovers = async () => {
    setBusyId('all-voiceovers');
    for (const scene of scenes) {
      if (!scene.audioUrl) {
        await generateSceneVoiceoverAction(projectId, scene.id!);
        await loadProject();
      }
    }
    setBusyId(null);
  };

  const toggleAudio = (url: string, id: string) => {
    if (playingId === id && currentAudio) {
      currentAudio.pause();
      setCurrentAudio(null);
      setPlayingId(null);
      return;
    }

    if (currentAudio) {
      currentAudio.pause();
    }

    const audio = new Audio(url);
    audio.onended = () => {
      setPlayingId(null);
      setCurrentAudio(null);
    };
    audio.play();
    setCurrentAudio(audio);
    setPlayingId(id);
  };

  const handleExport = async () => {
    setBusyId('export');
    try {
      const result = await exportFinalFilmAction(projectId, selectedVibe);
      if (result.success) {
        await loadProject();
      } else {
        alert('Export failed: ' + result.error);
      }
    } catch (err) {
      console.error('[v0] Export failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !project) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!project) return null;

  const voiceoversDone = scenes.filter(s => s.audioUrl).length;
  const isExporting = project.exportStatus === 'exporting';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-200 pb-20 transition-colors duration-300">
      {/* Cinematic Header */}
      <div className="relative h-72 overflow-hidden border-b border-slate-200 dark:border-slate-800">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600/20 to-slate-50 dark:to-slate-950 z-0" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-10 relative z-10">
          <Link href={`/projects/${projectId}/approve`} className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 mb-6 transition font-bold uppercase tracking-widest text-[10px]">
            <ArrowLeft className="w-4 h-4" />
            Back to Review Desk
          </Link>
          <div className="flex items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Badge className="bg-blue-600 dark:bg-blue-500/20 text-white dark:text-blue-400 border-none px-4 py-1 rounded-full text-[10px] font-black tracking-widest uppercase">Assembly Studio</Badge>
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm"><Mic className="w-4 h-4 text-blue-600 dark:text-blue-400" /></div>
                  <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm"><Music className="w-4 h-4 text-purple-600 dark:text-purple-400" /></div>
                </div>
              </div>
              <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none">{project.title}</h1>
              <p className="text-slate-600 dark:text-slate-400 mt-3 max-w-2xl text-sm leading-relaxed">Mixing and mastering your masterpiece. Layer in AI voiceovers and cinematic scores for a professional finish.</p>
            </div>
            <Button 
                onClick={handleGenerateAllVoiceovers}
                disabled={busyId !== null || voiceoversDone === scenes.length}
                className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 h-14 rounded-2xl shadow-xl shadow-blue-500/20 transition-transform active:scale-95"
            >
                {busyId === 'all-voiceovers' ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Mic className="w-5 h-5 mr-3" />}
                Generate Master Audio
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          
          {/* Main Workspace */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-blue-500" />
                    Scene Mixing
                </h2>
                <span className="text-sm text-slate-500">{scenes.length} Approved Scenes</span>
            </div>

            <div className="space-y-4">
              {scenes.map((scene) => (
                <Card key={scene.id} className="bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-blue-500/50 transition-all overflow-hidden group">
                  <div className="flex flex-col sm:flex-row">
                    <div className="w-full sm:w-48 aspect-video bg-black relative overflow-hidden">
                        <img src={scene.keyframeUrl} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:bg-white/20 transition">
                                <Play className="w-4 h-4 text-white fill-white" />
                            </div>
                        </div>
                        <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-black/60 rounded text-[10px] font-bold text-white uppercase tracking-widest">
                            SCENE {scene.sceneIndex}
                        </div>
                    </div>

                    <div className="flex-1 p-5 flex flex-col justify-between">
                        <div>
                            <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1">{scene.title}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 italic mb-4">
                                {scene.narrationScript || "Narration script pending generation..."}
                            </p>
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {scene.audioUrl ? (
                                    <div className="flex items-center gap-2">
                                        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 rounded-full border border-blue-200 dark:border-blue-500/20">
                                            <Headphones className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                            <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Mastered Audio</span>
                                        </div>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className={`w-8 h-8 rounded-full transition ${
                                                playingId === scene.id 
                                                    ? 'bg-red-500/10 text-red-600' 
                                                    : 'bg-blue-500/10 text-blue-600 hover:bg-blue-600 hover:text-white'
                                            }`}
                                            onClick={() => toggleAudio(scene.audioUrl!, scene.id!)}
                                        >
                                            {playingId === scene.id ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700">
                                        <Mic className="w-3 h-3 text-slate-500" />
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Awaiting Audio</span>
                                    </div>
                                )}
                            </div>

                            <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => handleGenerateVoiceover(scene.id!)}
                                disabled={busyId === scene.id}
                                className="h-8 text-xs font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10"
                            >
                                {busyId === scene.id ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <RefreshCw className="w-3 h-3 mr-1.5" />}
                                {scene.audioUrl ? 'Remaster' : 'Record'}
                            </Button>
                        </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Right Sidebar: Final Export */}
          <div className="space-y-8">
             {/* Music Selection */}
             <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2 uppercase tracking-tighter">
                    <Music className="w-5 h-5 text-purple-600" />
                    Cinematic Score
                </h3>
                <div className="space-y-3">
                    {['Orchestral Drama', 'Sci-Fi Ambient', 'Upbeat Corporate', 'Lo-Fi Chill'].map((vibe) => (
                        <div 
                            key={vibe} 
                            onClick={() => setSelectedVibe(vibe)}
                            className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer ${
                                selectedVibe === vibe 
                                    ? 'bg-purple-50 dark:bg-purple-500/10 border-purple-600 shadow-xl shadow-purple-500/10' 
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                            }`}
                        >
                            <span className={`text-xs font-black uppercase tracking-widest ${selectedVibe === vibe ? 'text-purple-600' : 'text-slate-500'}`}>{vibe}</span>
                            {selectedVibe === vibe ? <CheckCircle className="w-4 h-4 text-purple-600" /> : <Play className="w-3 h-3 text-slate-300" />}
                        </div>
                    ))}
                </div>
             </Card>

             {/* Export Section */}
             <Card className={`relative overflow-hidden group transition-all duration-500 p-8 shadow-2xl rounded-3xl border-none ${
                 isExporting 
                    ? 'bg-slate-900 ring-4 ring-blue-500/20' 
                    : project.exportStatus === 'failed'
                        ? 'bg-red-950 ring-4 ring-red-500/20'
                        : 'bg-gradient-to-br from-blue-600 to-indigo-800'
             }`}>
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-700" />
                
                <div className="relative z-10">
                    <h3 className="text-2xl font-black text-white mb-2 leading-tight">
                        {isExporting ? 'Final Render...' : project.exportStatus === 'failed' ? 'Export Failed' : 'Ready to Export?'}
                    </h3>
                    <p className="text-blue-100 text-xs font-bold uppercase tracking-widest opacity-80 mb-8">
                        {isExporting ? 'Cloud Processing' : project.exportStatus === 'failed' ? 'Check System Settings' : `Stitching ${scenes.length} Scenes`}
                    </p>

                    {project.exportStatus === 'failed' && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest leading-relaxed">
                                Transcoder Job Failed. This is usually due to missing assets or bucket permissions.
                            </p>
                        </div>
                    )}

                    {isExporting ? (
                        <div className="space-y-6 mb-8">
                            <div className="space-y-2">
                                <div className="flex justify-between text-[10px] font-black text-blue-400 uppercase tracking-widest">
                                    <span>Rendering Frame {project.exportProgress}%</span>
                                    <span>{project.exportProgress === 100 ? 'Finalizing' : 'Active'}</span>
                                </div>
                                <Progress value={project.exportProgress} className="h-3 bg-slate-800 border border-slate-700" />
                            </div>
                            <Button 
                                onClick={() => handleCheckStatus()}
                                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-black uppercase tracking-widest text-[10px] h-10 border border-slate-700 gap-2"
                            >
                                <RefreshCw className="w-3 h-3" />
                                Check Progress
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4 mb-8">
                            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-blue-200">
                                <span>Voiceover Mastery</span>
                                <CheckCircle className="w-4 h-4" />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-blue-200">
                                <span>Cinematic Sync</span>
                                {voiceoversDone === scenes.length ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4 opacity-50" />}
                            </div>
                        </div>
                    )}

                    <Button 
                        onClick={handleExport}
                        disabled={voiceoversDone < scenes.length || isExporting}
                        className={`w-full h-16 font-black uppercase tracking-widest text-sm rounded-2xl shadow-2xl transition-all active:scale-95 ${
                            isExporting 
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                                : 'bg-white text-blue-700 hover:bg-blue-50 shadow-blue-950/20'
                        }`}
                    >
                        {isExporting ? (
                            <div className="flex items-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Render in Progress
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Download className="w-5 h-5" />
                                Export Full Film
                            </div>
                        )}
                    </Button>
                    
                    {project.finalVideoUrl && project.exportStatus === 'exported' && (
                        <Link href={project.finalVideoUrl} target="_blank" className="block text-center mt-6">
                            <span className="text-[10px] font-black text-white uppercase tracking-widest underline underline-offset-8 decoration-white/30 hover:decoration-white transition">Download Last Production</span>
                        </Link>
                    )}
                </div>
             </Card>

             <Card className="bg-slate-900 border-slate-800 p-6">
                <div className="flex items-center gap-3 text-slate-400">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    <div>
                        <p className="text-xs font-bold text-white uppercase tracking-wider">AI Insight</p>
                        <p className="text-[10px] leading-relaxed mt-1">
                            Your script has been optimized for an 8-second pacing per scene. Total duration: {scenes.length * 8}s.
                        </p>
                    </div>
                </div>
             </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// Sub-component for icons that were missing
function RefreshCw(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  )
}
