'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { 
  LayoutDashboard, 
  Settings, 
  Clapperboard, 
  Film, 
  CheckSquare, 
  Music2,
  PlusCircle,
  ChevronRight,
  Sparkles,
  Zap,
  Library
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function AppSidebar() {
  const pathname = usePathname();
  const params = useParams();
  const projectId = params?.id as string;

  const mainNav = [
    { name: 'Dashboard', href: '/projects', icon: LayoutDashboard },
    { name: 'New Project', href: '/projects/new', icon: PlusCircle },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  const projectNav = projectId ? [
    { name: 'Storyboard', href: `/projects/${projectId}`, icon: Clapperboard },
    { name: 'Video Lab', href: `/projects/${projectId}/video`, icon: Film },
    { name: 'Review Desk', href: `/projects/${projectId}/approve`, icon: CheckSquare },
    { name: 'Assembly', href: `/projects/${projectId}/assemble`, icon: Music2 },
  ] : [];

  return (
    <aside className="w-64 h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sticky top-0 overflow-y-auto transition-colors duration-300 z-50">
      <div className="p-8">
        <Link href="/projects" className="flex items-center gap-3 group">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-600/20 group-hover:scale-110 transition-transform">
            <Zap className="w-5 h-5 text-white fill-white" />
          </div>
          <span className="text-xl font-black text-slate-900 dark:text-white tracking-tighter">
            Director<span className="text-blue-600">Byte</span>
          </span>
        </Link>
      </div>

      <div className="flex-1 px-4 py-4 space-y-8">
        {/* Main Navigation */}
        <div>
          <p className="px-4 mb-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">Platform</p>
          <nav className="space-y-1">
            {mainNav.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-xl transition-all duration-200 group",
                    isActive 
                      ? "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400" 
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={cn("w-4 h-4 transition-colors", isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200")} />
                    {item.name}
                  </div>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Project Contextual Navigation */}
        {projectId && (
          <div className="animate-in slide-in-from-left-4 duration-500">
            <p className="px-4 mb-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">Studio Pipeline</p>
            <nav className="space-y-1">
              {projectNav.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-xl transition-all duration-200",
                      isActive 
                        ? "bg-blue-600 text-white shadow-xl shadow-blue-600/20" 
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={cn("w-4 h-4", isActive ? "text-white" : "text-slate-400")} />
                      {item.name}
                    </div>
                    <ChevronRight className={cn("w-3 h-3 transition-transform", isActive ? "rotate-90" : "opacity-0")} />
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Pro Tier Display */}
      <div className="p-6 mt-auto">
        <div className="bg-gradient-to-br from-slate-900 to-black p-5 rounded-2xl border border-slate-800 shadow-2xl group">
          <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Sparkles className="w-4 h-4 text-blue-400" />
              </div>
              <Badge className="bg-blue-600 text-[8px] font-black uppercase tracking-widest border-none">Pro Studio</Badge>
          </div>
          <p className="text-[10px] font-bold text-slate-400 leading-relaxed mb-4 group-hover:text-slate-200 transition-colors">
            Generative quotas reset in <span className="text-white">12 days</span>.
          </p>
          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
              <div className="bg-blue-500 w-3/4 h-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
          </div>
        </div>
      </div>
    </aside>
  );
}

function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <span className={cn("px-2 py-0.5 rounded-full text-white", className)}>
            {children}
        </span>
    );
}
