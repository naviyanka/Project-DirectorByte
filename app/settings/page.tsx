'use client';

import { useTheme } from 'next-themes';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Moon, Sun, Monitor, 
  Cpu, HardDrive, User, 
  Shield, Bell, Zap,
  Settings as SettingsIcon,
  Globe, Mail, Lock,
  ChevronRight, ExternalLink
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-8 lg:p-12 transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <SettingsIcon className="w-8 h-8 text-blue-600" />
            System Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">Manage your AI studio preferences and infrastructure.</p>
        </header>

        <div className="space-y-8">
          {/* Section: Appearance */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 px-2">Appearance</h2>
            <Card className="p-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between gap-8">
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Visual Theme</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Select how DirectorByte looks on your device.</p>
                </div>
                
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  {[
                    { id: 'light', icon: Sun, label: 'Light' },
                    { id: 'dark', icon: Moon, label: 'Dark' },
                    { id: 'system', icon: Monitor, label: 'System' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTheme(t.id)}
                      className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-all ${
                        theme === t.id 
                          ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <t.icon className="w-4 h-4" />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          </section>

          {/* Section: AI Configuration */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 px-2">AI Engine</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex items-start gap-4 hover:shadow-md transition">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <Zap className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Gemini 1.5 Pro</h3>
                    <p className="text-xs text-slate-500 mt-1 italic">Used for script & storyboard generation.</p>
                    <Badge className="mt-3 bg-blue-100 dark:bg-blue-500/10 text-blue-600 border-none">Active</Badge>
                  </div>
               </Card>
               <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex items-start gap-4 hover:shadow-md transition">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                    <Cpu className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Veo 3.1 & Imagen 3</h3>
                    <p className="text-xs text-slate-500 mt-1 italic">Used for video and keyframe rendering.</p>
                    <Badge className="mt-3 bg-purple-100 dark:bg-purple-500/10 text-purple-600 border-none">Active</Badge>
                  </div>
               </Card>
            </div>
          </section>

          {/* Section: Infrastructure */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 px-2">Infrastructure</h2>
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
               <div className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-slate-400" />
                    <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Project ID</p>
                        <p className="text-xs text-slate-500">directorbyte-dev</p>
                    </div>
                  </div>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
               </div>
               <div className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <div className="flex items-center gap-3">
                    <HardDrive className="w-4 h-4 text-slate-400" />
                    <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Default Bucket</p>
                        <p className="text-xs text-slate-500">gs://directorbyte-dev-videos</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 dark:bg-green-500/10">Healthy</Badge>
               </div>
            </Card>
          </section>

          {/* Section: Account & Security */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 px-2">Account</h2>
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 p-1">
                        <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center">
                            <User className="w-8 h-8 text-blue-600" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Studio Admin</h3>
                        <p className="text-sm text-slate-500">admin@directorbyte.studio</p>
                    </div>
                    <Button variant="outline" size="sm" className="ml-auto">Edit Profile</Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
                    <button className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition group text-left">
                        <div className="flex items-center gap-3">
                            <Lock className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Security Settings</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                    </button>
                    <button className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition group text-left">
                        <div className="flex items-center gap-3">
                            <Bell className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Notification Prefs</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                    </button>
                </div>
            </Card>
          </section>

          <div className="pt-10 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
             <Button variant="ghost" className="text-slate-500">Reset to Defaults</Button>
             <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8">Save Changes</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
