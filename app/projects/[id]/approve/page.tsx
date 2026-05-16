'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, CheckCircle, AlertCircle, Play, 
  MessageSquare, ThumbsUp, ThumbsDown, Loader2 
} from 'lucide-react';
import Link from 'next/link';
import { getProjectAction } from '@/app/projects/actions';
import { updateSceneApprovalAction, bulkApproveScenesAction } from '../video-actions';
import { Project, Scene } from '@/lib/db/schemas';

export default function ApprovePage() {
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [busySceneId, setBusySceneId] = useState<string | null>(null);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const handleApprove = async (sceneId: string) => {
    setBusySceneId(sceneId);
    await updateSceneApprovalAction(projectId, sceneId, 'approved');
    await loadProject();
    setBusySceneId(null);
  };

  const handleRevision = async (sceneId: string) => {
    const notes = prompt('What needs to be changed?');
    if (notes === null) return;
    
    setBusySceneId(sceneId);
    await updateSceneApprovalAction(projectId, sceneId, 'revision', notes);
    await loadProject();
    setBusySceneId(null);
  };

  const handleBulkApprove = async () => {
    if (!confirm('Approve all generated scenes?')) return;
    setLoading(true);
    await bulkApproveScenesAction(projectId);
    await loadProject();
    setLoading(false);
  };

  const approvedScenes = scenes.filter((s) => s.approvalStatus === 'approved').length;
  const readyForApproval = scenes.filter((s) => s.videoUrl && s.approvalStatus !== 'approved').length;

  if (loading && !project) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href={`/projects/${projectId}/video`} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-full transition">
                <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              </Link>
              <div>
                <h1 className="text-xl font-black text-slate-900 dark:text-white leading-none">Review Desk</h1>
                <p className="text-[10px] text-slate-500 mt-2 uppercase tracking-widest font-black">{project.title}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-slate-50 dark:bg-slate-900 text-[10px] font-black tracking-widest">{approvedScenes} / {scenes.length} Approved</Badge>
              {readyForApproval > 0 && (
                <Button 
                  size="sm" 
                  onClick={handleBulkApprove}
                  className="bg-green-600 hover:bg-green-700 text-white flex gap-2 font-bold rounded-full px-4"
                >
                  <ThumbsUp className="w-3 h-3" />
                  Approve All
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {scenes.map((scene) => (
            <Card key={scene.id} className={`overflow-hidden border-2 transition-all duration-500 bg-white dark:bg-slate-900 ${
              scene.approvalStatus === 'approved' 
                ? 'border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.1)]' 
                : 'border-slate-200 dark:border-slate-800'
            }`}>
              <div className="flex flex-col md:flex-row">
                {/* Video Column */}
                <div className="w-full md:w-2/5 aspect-video bg-black relative">
                  {scene.videoUrl ? (
                    <video 
                      src={scene.videoUrl} 
                      controls 
                      className="w-full h-full object-contain"
                      poster={scene.keyframeUrl}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-slate-900">
                      <Loader2 className="w-8 h-8 animate-spin opacity-20 mb-2" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">Waiting for video...</p>
                    </div>
                  )}
                  {scene.approvalStatus === 'approved' && (
                    <div className="absolute top-3 left-3">
                      <Badge className="bg-green-600 border-none text-white shadow-xl flex gap-1 font-black text-[10px] tracking-widest px-3 py-1 rounded-full">
                        <CheckCircle className="w-3 h-3" /> Approved
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Info Column */}
                <div className="flex-1 p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">Scene {scene.sceneIndex}: {scene.title}</h3>
                      {scene.approvalStatus === 'revision' && (
                        <Badge variant="destructive" className="flex gap-1 font-black text-[10px] tracking-widest uppercase">
                          <AlertCircle className="w-3 h-3" /> Revision
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6 italic">{scene.description}</p>
                    
                    {scene.qualityNotes && (
                      <div className="bg-amber-50 dark:bg-amber-500/10 p-4 rounded-xl border border-amber-100 dark:border-amber-500/20 flex gap-3 items-start mb-6">
                        <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed font-medium">"{scene.qualityNotes}"</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!scene.videoUrl || busySceneId === scene.id}
                      onClick={() => handleRevision(scene.id!)}
                      className="text-red-600 border-red-100 dark:border-red-500/20 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-700 font-bold px-4"
                    >
                      <ThumbsDown className="w-3 h-3 mr-2" />
                      Revision
                    </Button>
                    <Button
                      variant={scene.approvalStatus === 'approved' ? 'default' : 'outline'}
                      size="sm"
                      disabled={!scene.videoUrl || busySceneId === scene.id || scene.approvalStatus === 'approved'}
                      onClick={() => handleApprove(scene.id!)}
                      className={scene.approvalStatus === 'approved' 
                        ? 'bg-green-600' 
                        : 'border-green-600 text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10 font-bold px-4'
                      }
                    >
                      {busySceneId === scene.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-3 h-3 mr-2" />}
                      {scene.approvalStatus === 'approved' ? 'Approved' : 'Approve Scene'}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Final Assembly Card */}
        {approvedScenes === scenes.length && (
          <Card className="mt-16 p-10 bg-gradient-to-br from-blue-600 to-indigo-800 text-white border-none shadow-2xl relative overflow-hidden group">
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-1000" />
            <div className="flex flex-col items-center text-center max-w-lg mx-auto relative z-10">
              <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mb-8 backdrop-blur-xl shadow-inner border border-white/30">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-3xl font-black mb-3 tracking-tight">Ready for Assembly</h2>
              <p className="text-blue-100 mb-10 leading-relaxed font-medium">
                All cinematic scenes have been locked and approved. Proceed to the final stage to master your film with AI narration and scores.
              </p>
              <Link href={`/projects/${projectId}/assemble`} className="w-full">
                <Button className="bg-white text-blue-700 hover:bg-blue-50 font-black px-12 py-7 text-xl rounded-2xl shadow-2xl shadow-blue-950/20 w-full transition-transform active:scale-95">
                  Assemble Final Film
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
