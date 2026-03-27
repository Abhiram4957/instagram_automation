import { useEffect, useState } from 'react';
import { Check, Sparkles, Layers3, TrendingUp, LayoutDashboard } from 'lucide-react';

import { apiRequest } from '../api/client';
import { EliteModal } from '../components/EliteModal';
import { ProjectCreateForm } from '../components/ProjectCreateForm';
import { ProjectSwitcher } from '../components/ProjectSwitcher';
import { StatusBadge } from '../components/StatusBadge';
import { TrendTicker } from '../components/TrendTicker';
import { useAppAuth } from '../providers/auth-context';

export function DashboardPage() {
  const auth = useAppAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => localStorage.getItem('instaflow_projectId') || ''
  );

  useEffect(() => {
    const handleStorage = () => {
      setSelectedProjectId(localStorage.getItem('instaflow_projectId') || '');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);
  const [contentItems, setContentItems] = useState([]);
  const [trendInsight, setTrendInsight] = useState(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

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
  }, [auth]);

  useEffect(() => {
    const load = async () => {
      if (!selectedProjectId) return;
      try {
        const data = await apiRequest(`/content?projectId=${selectedProjectId}`, {}, auth);
        setContentItems(data);
        // Find latest trend if any
        const latest = data.find(i => i.trendInsight);
        if (latest) setTrendInsight(latest.trendInsight);
      } catch (e) {}
    };
    load();
  }, [selectedProjectId, auth]);

  const handleSelectProject = (id) => {
    setSelectedProjectId(id);
    localStorage.setItem('instaflow_projectId', id);
  };

  const metrics = {
    drafts: contentItems.filter(i => i.status === 'draft').length,
    scheduled: contentItems.filter(i => i.status === 'approved' || i.status === 'scheduled').length,
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary opacity-60 px-1">Global Intelligence</p>
          <h1 className="display-font text-5xl font-extrabold tracking-tighter text-text-main">Performance Hub</h1>
        </div>
        <button 
          className="primary-button group"
          onClick={() => setIsProjectModalOpen(true)}
        >
           <Sparkles className="mr-2 h-4 w-4 group-hover:rotate-12 transition" />
           Deploy New Project
        </button>
      </div>

      <ProjectSwitcher 
        metrics={metrics}
        onSelectProject={handleSelectProject} 
        projects={projects} 
        selectedProjectId={selectedProjectId} 
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_450px] gap-10 items-start">
        {/* LEFT: CONTENT PIPELINE */}
        <div className="space-y-10">
          <div className="panel glass border-white/5 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <Layers3 size={18} />
                  </div>
                  <h3 className="display-font text-2xl font-bold">Content Pipeline</h3>
               </div>
               <div className="px-3 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-bold opacity-40">
                  {contentItems.length} ACTIVE ITEMS
               </div>
            </div>
            
            <div className="space-y-4">
              {contentItems.slice(0, 6).map(item => (
                <div key={item._id} className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-primary/20 transition-all group/item">
                   <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-xl bg-bg-surface flex items-center justify-center border border-white/10 text-primary group-hover/item:bg-primary group-hover/item:text-bg-dim transition-colors">
                         <span className="text-xs font-black font-mono">#{item._id.slice(-2)}</span>
                      </div>
                      <div>
                         <p className="font-bold text-lg tracking-tight mb-1">{item.title}</p>
                         <div className="flex items-center gap-3">
                            <StatusBadge status={item.status} />
                            <span className="text-[10px] font-bold opacity-30 uppercase tracking-widest">v{item.version}</span>
                         </div>
                      </div>
                   </div>
                   <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                         <p className="text-[10px] font-bold text-text-muted opacity-40 uppercase tracking-widest">Last Updated</p>
                         <p className="text-xs font-medium opacity-60">Today, 12:45 PM</p>
                      </div>
                   </div>
                </div>
              ))}
              {contentItems.length === 0 && (
                <div className="py-20 text-center opacity-20">
                   <LayoutDashboard size={48} className="mx-auto mb-4" />
                   <p className="text-sm font-bold uppercase tracking-widest">No Active Operations</p>
                </div>
              )}
            </div>
            {/* Background decorative element */}
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-primary/5 blur-[100px] pointer-events-none group-hover:bg-primary/10 transition-colors duration-1000" />
          </div>
        </div>

        {/* RIGHT: STRATEGY & INTEL */}
        <div className="space-y-12">
           <TrendTicker insight={trendInsight} />
           
           
        </div>
      </div>

      <EliteModal 
        isOpen={isProjectModalOpen} 
        onClose={() => setIsProjectModalOpen(false)} 
        title="Initialize Operation"
      >
        <ProjectCreateForm onCreated={() => {
          setIsProjectModalOpen(false);
          // Reload logic would go here
        }} />
      </EliteModal>
    </div>
  );
}
