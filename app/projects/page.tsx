import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, Sparkles, Folder, Calendar, Clock } from 'lucide-react';
import { listProjectsByUser } from '@/lib/db/queries';
import { format } from 'date-fns';

export const metadata = {
  title: 'Projects - DirectorByte',
  description: 'Manage your AI-generated film projects',
};

export default async function ProjectsPage() {
  const userId = 'demo-user'; // In production, get from auth
  let projects = [];
  let error = null;

  try {
    projects = await listProjectsByUser(userId);
  } catch (e: any) {
    console.error('[ProjectsPage] Failed to fetch projects:', e.message);
    error = e.message;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 transition-colors duration-300">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-8 h-8 text-blue-600" />
                DirectorByte
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">AI-Powered Film Generation Platform</p>
            </div>
            <Link href="/projects/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6">
                New Project
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {error ? (
          <div className="max-w-md mx-auto">
            <Card className="p-6 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400">
              <h3 className="font-bold mb-2 text-lg">Database Connection Error</h3>
              <p className="text-sm opacity-90 mb-4">
                The application could not connect to Firestore. This usually means the database has not been initialized.
              </p>
              <div className="bg-white/50 dark:bg-black/50 p-3 rounded-lg text-xs font-mono break-all">
                {error}
              </div>
            </Card>
          </div>
        ) : projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="p-6 h-full hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex flex-col group">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-2 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg group-hover:scale-110 transition-transform">
                      <Folder className="w-6 h-6" />
                    </div>
                    <div className="flex gap-2">
                      <div className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {(project as any).language || 'English'}
                      </div>
                      <div className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        project.status === 'completed' ? 'bg-green-100 dark:bg-green-500/10 text-green-700 dark:text-green-400' :
                        project.status === 'videos-generated' ? 'bg-purple-100 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400' :
                        project.status === 'keyframes-generated' ? 'bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400' :
                        'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400'
                      }`}>
                        {project.status.replace('-', ' ')}
                      </div>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{project.title}</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 line-clamp-2 flex-grow">
                    {project.description || 'No description provided.'}
                  </p>
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      {format(project.createdAt, 'MMM d, yyyy')}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      {project.sceneCount || 0} Scenes
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <Card className="p-12 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 text-center max-w-md mx-auto shadow-sm">
              <Sparkles className="w-12 h-12 text-blue-600 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Projects Yet</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm mb-8">
                Create your first project to start generating AI films from your stories.
              </p>
              <Link href="/projects/new">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black w-full py-6 text-lg rounded-xl shadow-lg shadow-blue-500/20">
                  Create First Project
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </Card>
          </div>
        )}

        {/* Features Grid */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: '🎬', title: 'Story Expansion', desc: 'AI analyzes your story and expands it with cinematic detail and emotional beats.' },
            { icon: '🎨', title: 'Visual Generation', desc: 'Generate stunning keyframe images for each scene using Google Imagen.' },
            { icon: '🎥', title: 'Video Creation', desc: 'Create motion videos from images with Veo, then assemble into a complete film.' }
          ].map((f) => (
            <Card key={f.title} className="p-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500/50 transition-colors">
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-lg">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {f.desc}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
