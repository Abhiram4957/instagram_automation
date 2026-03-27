import { useEffect, useState } from 'react';
import { Bot, Layers3, Sparkles } from 'lucide-react';
import { ChatPanel } from '../components/ChatPanel';
import { ScriptViewer } from '../components/ScriptViewer';
import { StatusBadge } from '../components/StatusBadge';
import { useContentStudio } from '../hooks/useContentStudio';
import { useAppAuth } from '../providers/auth-context';
import { apiRequest } from '../api/client';
import { formatDateTime } from '../utils/date';

export function StudioPage() {
  const auth = useAppAuth();
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => localStorage.getItem('instaflow_projectId') || ''
  );
  const [activeTab, setActiveTab] = useState('editor');

  // Sync with global header project switcher
  useEffect(() => {
    const handleStorage = () => {
      setSelectedProjectId(localStorage.getItem('instaflow_projectId') || '');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const studio = useContentStudio(auth, selectedProjectId);

  const {
    selectedProject,
    contentItems,
    selectedContent,
    selectedContentId,
    setSelectedContentId,
    chatMessages,
    busyAction,
    runAction,
    syncContentItem,
    loadContent,
    loadLog,
    notice,
  } = studio;

  const draftCount = contentItems.filter((item) => item.status === 'draft').length;
  const readyCount = contentItems.filter((item) =>
    ['approved', 'scheduled', 'posted'].includes(item.status),
  ).length;

  const handleSaveVersion = async ({ title, scriptJson }) => {
    if (!selectedContentId) return;
    try {
      const response = await apiRequest(`/content/${selectedContentId}`, {
        method: 'PATCH',
        body: { title, scriptJson }
      }, auth);
      syncContentItem(response);
      await loadLog(selectedContentId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedContentId) return;
    try {
      const response = await apiRequest(`/content/${selectedContentId}`, {
        method: 'PATCH',
        body: { status }
      }, auth);
      syncContentItem(response);
      await loadLog(selectedContentId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveMediaUrl = async (finalMediaUrl) => {
    if (!selectedContentId) return;
    try {
      const response = await apiRequest(`/content/${selectedContentId}`, {
        method: 'PATCH',
        body: { finalMediaUrl }
      }, auth);
      syncContentItem(response);
      await loadLog(selectedContentId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestImprovements = async (mediaUrl) => {
    if (!selectedContentId) return;
    try {
      const response = await apiRequest(`/content/${selectedContentId}/improvements`, {
        method: 'POST',
        body: { mediaUrl }
      }, auth);
      syncContentItem(response);
      await loadLog(selectedContentId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOptimizeSchedule = async () => {
    if (!selectedContent) return;
    runAction({ action: 'schedule-optimize', prompt: 'Analyze best time to post' });
  };

  const handleSaveSchedule = async (timeStr) => {
    if (!selectedContentId || !selectedProjectId || !timeStr) return;
    try {
      const scheduledFor = new Date(timeStr).toISOString();
      const hasSchedule = Boolean(selectedContent?.schedule?._id);

      await apiRequest(hasSchedule ? `/schedule/${selectedContent.schedule._id}` : '/schedule', {
        method: hasSchedule ? 'PATCH' : 'POST',
        body: hasSchedule
          ? { scheduledFor, manualOverride: true }
          : {
              projectId: selectedProjectId,
              contentItemId: selectedContentId,
              scheduledFor,
              manualOverride: true,
            }
      }, auth);
      await loadContent(selectedProjectId);
      await loadLog(selectedContentId);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <section className="panel glass border-primary/10 relative overflow-hidden">
        <div className="relative z-10 flex flex-col gap-8 2xl:flex-row 2xl:items-end 2xl:justify-between">
          <div className="max-w-3xl space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary opacity-70">
              Creative Operations
            </p>
            <div className="space-y-3">
              <h1 className="display-font text-4xl font-extrabold tracking-tight text-text-main sm:text-5xl">
                AI Content Studio
              </h1>
              <p className="max-w-2xl text-sm leading-7 text-text-muted">
                Generate ideas with the agent, refine every script detail, and move the strongest
                drafts into your posting pipeline without leaving this workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-primary/15 bg-primary/10 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary opacity-80">
                  Active Project
                </p>
                <p className="mt-2 text-sm font-semibold text-text-main">
                  {selectedProject?.name || 'Select a project from the header'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
                  Focus Draft
                </p>
                <p className="mt-2 text-sm font-semibold text-text-main">
                  {selectedContent?.title || 'Choose a draft to begin'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-black/20 p-4 shadow-xl shadow-black/10">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
                Total Drafts
              </p>
              <p className="mt-3 display-font text-3xl font-extrabold text-text-main">
                {contentItems.length}
              </p>
              <p className="mt-2 text-xs text-text-muted opacity-70">
                All content versions inside the current project.
              </p>
            </div>
            <div className="rounded-3xl border border-primary/15 bg-primary/10 p-4 shadow-xl shadow-primary/5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary opacity-80">
                In Drafting
              </p>
              <p className="mt-3 display-font text-3xl font-extrabold text-text-main">
                {draftCount}
              </p>
              <p className="mt-2 text-xs text-text-muted opacity-70">
                Scripts still being refined or reviewed.
              </p>
            </div>
            <div className="rounded-3xl border border-secondary/15 bg-secondary/10 p-4 shadow-xl shadow-secondary/5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-90">
                Ready To Ship
              </p>
              <p className="mt-3 display-font text-3xl font-extrabold text-text-main">
                {readyCount}
              </p>
              <p className="mt-2 text-xs text-text-muted opacity-70">
                Approved or scheduled items ready for execution.
              </p>
            </div>
          </div>
        </div>
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -bottom-20 left-12 h-52 w-52 rounded-full bg-secondary/10 blur-[110px]" />
      </section>

      {notice ? (
        <div className="rounded-2xl border border-secondary/20 bg-secondary/10 px-5 py-4 text-sm font-medium text-secondary">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-[320px_minmax(0,1fr)] items-start">
        <aside className="panel glass border-primary/10 relative overflow-hidden xl:sticky xl:top-28">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-primary/10 p-2 text-primary">
                  <Layers3 size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-secondary opacity-60">
                    Studio Library
                  </p>
                  <p className="mt-1 text-sm font-semibold text-text-main">
                    Drafts for the current project
                  </p>
                </div>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted">
                {contentItems.length} items
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
                Project Context
              </p>
              <p className="mt-2 text-base font-bold text-text-main">
                {selectedProject?.name || 'Waiting for project selection'}
              </p>
              <p className="mt-1 text-xs leading-5 text-text-muted opacity-70">
                {selectedProject?.instagramHandle
                  ? `Publishing through @${selectedProject.instagramHandle}`
                  : 'Use the global project switcher to load a specific content library.'}
              </p>
            </div>

            <div className="mt-6 max-h-[calc(100vh-21rem)] space-y-3 overflow-y-auto pr-1 custom-scrollbar">
              {contentItems.length > 0 ? (
                contentItems.map((item) => (
                  <button
                    key={item._id}
                    onClick={() => setSelectedContentId(item._id)}
                    className={[
                      'w-full rounded-3xl border p-4 text-left transition-all duration-300',
                      selectedContentId === item._id
                        ? 'border-primary/40 bg-primary/10 shadow-lg shadow-primary/10'
                        : 'border-white/5 bg-white/5 hover:-translate-y-0.5 hover:border-white/10 hover:bg-white/10',
                    ].join(' ')}
                    type="button"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <StatusBadge status={item.status} />
                      <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-70">
                        v{item.version}
                      </span>
                    </div>
                    <p
                      className={`mt-4 line-clamp-2 text-sm font-bold leading-6 ${
                        selectedContentId === item._id ? 'text-primary' : 'text-text-main'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-text-muted opacity-50">
                      Updated {formatDateTime(item.updatedAt)}
                    </p>
                  </button>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-6 py-16 text-center text-text-muted opacity-60">
                  <Layers3 size={40} className="mx-auto mb-4" />
                  <p className="text-xs font-bold uppercase tracking-[0.25em]">No drafts found</p>
                  <p className="mt-3 text-sm leading-6">
                    Generate a script from the AI tab to populate this library.
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-primary/10 blur-[100px]" />
        </aside>

        <div className="min-w-0 space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-white/5 bg-black/20 p-1.5 lg:w-fit">
              <button
                onClick={() => setActiveTab('editor')}
                className={`flex-1 rounded-xl px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] transition-all duration-300 sm:flex-none ${
                  activeTab === 'editor'
                    ? 'bg-primary text-bg-dim shadow-xl shadow-primary/20'
                    : 'text-text-muted hover:bg-white/5 hover:text-text-main'
                }`}
                type="button"
              >
                Script Editor
              </button>
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex-1 rounded-xl px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] transition-all duration-300 sm:flex-none ${
                  activeTab === 'chat'
                    ? 'bg-secondary text-bg-dim shadow-xl shadow-secondary/20'
                    : 'text-text-muted hover:bg-white/5 hover:text-text-main'
                }`}
                type="button"
              >
                AI Generator
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:w-[440px]">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Active Draft
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-text-main">
                  {selectedContent?.title || 'No draft selected'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
                  <Bot className="h-3.5 w-3.5 text-secondary" />
                  Workspace Mode
                </div>
                <p className="mt-2 text-sm font-semibold text-text-main">
                  {activeTab === 'editor' ? 'Editing structured draft' : 'Running AI actions'}
                </p>
              </div>
            </div>
          </div>

          <div className="w-full min-w-0">
            {activeTab === 'chat' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <ChatPanel
                  busyAction={busyAction}
                  messages={chatMessages}
                  onRunAction={runAction}
                  project={selectedProject}
                  selectedContent={selectedContent}
                />
              </div>
            )}

            {activeTab === 'editor' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <ScriptViewer
                  busyAction={busyAction}
                  content={selectedContent}
                  key={selectedContent ? `${selectedContent._id}:${selectedContent.updatedAt}` : 'empty-script'}
                  onSaveVersion={handleSaveVersion}
                  onStatusChange={handleStatusChange}
                  onSaveMediaUrl={handleSaveMediaUrl}
                  onRequestImprovements={handleRequestImprovements}
                  onOptimizeSchedule={handleOptimizeSchedule}
                  onSaveSchedule={handleSaveSchedule}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
