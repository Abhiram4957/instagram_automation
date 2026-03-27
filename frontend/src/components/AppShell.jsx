import { 
  BellDot, 
  Calendar, 
  Clock, 
  LayoutDashboard, 
  Sparkles, 
  UserCircle 
} from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { apiRequest } from '../api/client';
import { AuthActions } from '../providers/AuthProvider';
import { useAppAuth } from '../providers/auth-context';
import { ProjectSwitcher } from './ProjectSwitcher';

export function AppShell() {
  const auth = useAppAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => localStorage.getItem('instaflow_projectId') || ''
  );

  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiRequest('/projects', {}, auth);
        setProjects(data);
        if (!selectedProjectId && data.length > 0) {
          setSelectedProjectId(data[0]._id);
        }
      } catch (e) {}
    };
    load();
  }, [auth, selectedProjectId]);

  const handleSelectProject = (id) => {
    setSelectedProjectId(id);
    localStorage.setItem('instaflow_projectId', id);
    window.dispatchEvent(new Event('storage')); // Notify other components
  };

  return (
    <div className="flex min-h-screen bg-bg-dim text-text-main font-sans selection:bg-primary/30">
      {/* --- ELITE SIDEBAR NAVIGATION --- */}
      <aside className="fixed inset-y-0 left-0 z-50 w-20 flex flex-col items-center py-8 bg-bg-dim border-r border-white/5 glass shadow-2xl transition-all duration-300 hover:w-64 group">
        <div className="mb-10 relative">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20 rotate-3 group-hover:rotate-0 transition-transform">
            <span className="text-xl font-black text-white italic">IF</span>
          </div>
          <div className="absolute -inset-2 bg-primary/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        <nav className="flex-1 w-full px-4 space-y-4">
          <SidebarLink to="/" icon={<LayoutDashboard size={20} />} label="Command Center" />
          <SidebarLink to="/studio" icon={<Sparkles size={20} />} label="AI Content Studio" />
          <SidebarLink to="/calendar" icon={<Calendar size={20} />} label="Publishing Hub" />
          <SidebarLink to="/activity" icon={<Clock size={20} />} label="Audit Logs" />
        </nav>

        <div className="mt-auto px-4 w-full pt-8 border-t border-white/5 space-y-4">
          <div className="flex items-center gap-4 px-3 py-2 text-text-muted hover:text-text-main cursor-pointer truncate">
            <UserCircle size={20} className="shrink-0" />
            <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold uppercase tracking-widest truncate">
              {auth.user?.name || 'Operator'}
            </div>
          </div>
          <AuthActions />
        </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 ml-20 transition-all duration-300">
        {/* Global Floating Header */}
        <header className="sticky top-0 z-40 h-20 px-8 flex items-center justify-between border-b border-white/5 bg-bg-dim/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <h1 className="display-font text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-text-main to-text-muted">
              InstaFlow <span className="text-primary italic">AI</span>
            </h1>
            <div className="h-6 w-px bg-white/10 mx-2" />
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-secondary">
              <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
              Elite Operator Mode
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:block w-72">
               <ProjectSwitcher 
                 projects={projects} 
                 selectedProjectId={selectedProjectId} 
                 onSelectProject={handleSelectProject}
                 compact={true}
               />
            </div>
            <div className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-text-muted">
              <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
              Agent Core: Active
            </div>
            <button className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-text-muted hover:text-primary hover:border-primary/40 transition-all">
              <BellDot size={18} />
            </button>
          </div>
        </header>

        {/* Page Scrolling Area */}
        <div className="p-8 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function SidebarLink({ to, icon, label }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`
        flex items-center gap-4 px-3 py-4 rounded-2xl transition-all duration-300 relative group/link
        ${isActive 
          ? 'bg-primary/10 text-primary shadow-lg shadow-primary/5' 
          : 'text-text-muted hover:bg-white/5 hover:text-text-main'}
      `}
    >
      <div className={`shrink-0 transition-transform ${isActive ? 'scale-110' : 'group-hover/link:scale-110'}`}>
        {icon}
      </div>
      <span className="opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-sm font-bold tracking-tight flex-1">
        {label}
      </span>
      {isActive && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full shadow-[0_0_8px_rgba(192,193,255,0.4)]" />
      )}
    </Link>
  );
}
