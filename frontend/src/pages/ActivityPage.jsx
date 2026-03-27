import { useEffect, useState } from 'react';
import { Clock, MessageSquare, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../api/client';
import { LogsTracker } from '../components/LogsTracker';
import { MessagingPanel } from '../components/MessagingPanel';
import { useAppAuth } from '../providers/auth-context';

export function ActivityPage() {
  const auth = useAppAuth();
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
  const [selectedContentId, setSelectedContentId] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    const load = async () => {
      if (!selectedProjectId) return;
      const data = await apiRequest(`/content?projectId=${selectedProjectId}`, {}, auth);
      setContentItems(data);
      if (data.length > 0) setSelectedContentId(data[0]._id);
    };
    load();
  }, [selectedProjectId, auth]);

  useEffect(() => {
    const load = async () => {
      if (!selectedContentId) return;
      const data = await apiRequest(`/logs/${selectedContentId}`, {}, auth);
      setSelectedLog(data);
    };
    load();
  }, [selectedContentId, auth]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
      <div className="space-y-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-secondary/10 text-secondary"><Clock size={20}/></div>
          <h2 className="display-font text-3xl font-bold">Operational Audit Logs</h2>
        </div>
        
        <div className="panel glass border-white/5 bg-white/[0.02]">
          <div className="mb-6 flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-widest text-text-muted opacity-40">System Trace</p>
            <div className="flex items-center gap-2 text-[10px] font-bold text-green-500">
               <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
               LIVE STREAM ACTIVE
            </div>
          </div>
          
          <div className="space-y-4">
             {contentItems.map(item => (
                <button 
                  key={item._id}
                  onClick={() => setSelectedContentId(item._id)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${selectedContentId === item._id ? 'bg-primary/5 border-primary/20' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
                >
                  <div className="flex items-center gap-4">
                     <p className={`font-bold ${selectedContentId === item._id ? 'text-primary' : ''}`}>{item.title}</p>
                     <p className="text-[10px] opacity-40 font-mono">ID: {item._id.slice(-6)}</p>
                  </div>
                  <ShieldAlert size={14} className={item.status === 'failed' ? 'text-red-500' : 'opacity-0'} />
                </button>
             ))}
          </div>

          <div className="mt-10 pt-10 border-t border-white/5">
             <LogsTracker log={selectedLog} onToggleCheckpoint={() => {}} />
          </div>
        </div>
      </div>

      <div className="space-y-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary"><MessageSquare size={20}/></div>
          <h2 className="display-font text-3xl font-bold">Communications</h2>
        </div>
        <MessagingPanel projectId={selectedProjectId} />
      </div>
    </div>
  );
}
