export function ProjectSwitcher({ projects, selectedProjectId, onSelectProject, metrics = { drafts: 0, scheduled: 0 }, compact = false }) {
  const selectedProject = projects.find((project) => project._id === selectedProjectId);

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <select
            className="w-full rounded-xl border border-white/10 bg-white/5 pl-4 pr-10 py-2.5 text-xs font-bold text-text-main transition-all focus:border-primary/40 focus:ring-4 focus:ring-primary/5 hover:bg-white/10 appearance-none cursor-pointer"
            onChange={(event) => onSelectProject(event.target.value)}
            value={selectedProjectId}
          >
            <option value="" className="bg-bg-dim text-text-muted">Select Project...</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id} className="bg-bg-dim text-text-main">
                {project.name}
              </option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted opacity-40 text-[10px]">
            ▼
          </div>
        </div>
        {selectedProject && (
          <div className="hidden xl:flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20">
            <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-primary truncate max-w-[100px]">
              {selectedProject.instagramHandle || 'NO HANDLE'}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="panel glass border-primary/10 relative overflow-hidden group">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between relative z-10">
        <div className="flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60 mb-3 px-1">Project Scope</p>
          <div className="flex flex-col gap-4 md:flex-row items-stretch">
            <div className="relative flex-1 max-w-xl">
              <select
                className="w-full rounded-xl border border-outline/20 bg-white/5 px-5 py-4 text-sm text-text-main transition-all focus:border-primary/40 hover:bg-white/10 appearance-none cursor-pointer pr-10"
                onChange={(event) => onSelectProject(event.target.value)}
                value={selectedProjectId}
              >
                <option value="" className="bg-bg-dim text-text-muted">Select an Instagram project</option>
                {projects.map((project) => (
                  <option key={project._id} value={project._id} className="bg-bg-dim text-text-main">
                    {project.name} {project.instagramHandle ? `(@${project.instagramHandle})` : ''}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted opacity-40">
                ▼
              </div>
            </div>

            <div className="rounded-xl border border-white/5 bg-white/5 px-6 py-4 text-sm text-text-muted relative overflow-hidden">
              {selectedProject ? (
                <div className="relative z-10">
                  <p className="font-bold text-primary tracking-tight">{selectedProject.name}</p>
                  <p className="mt-1 text-xs font-medium text-text-main opacity-80">
                    {selectedProject.instagramHandle
                      ? `@${selectedProject.instagramHandle}`
                      : 'No handle linked'}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">
                      {selectedProject.timezone || 'Asia/Kolkata'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="italic opacity-40">Choose a project to synchronize content hooks and scheduling data.</p>
              )}
              {/* Subtle decorative glow */}
              <div className="absolute -right-4 -bottom-4 pointer-events-none opacity-10 blur-xl w-16 h-16 bg-primary" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm md:w-80">
          <div className="metric-card bg-primary/5 border border-primary/10 shadow-lg shadow-primary/5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary opacity-80">Drafts</p>
            <p className="mt-1 display-font text-4xl font-extrabold text-text-main tracking-tighter">{metrics.drafts}</p>
          </div>
          <div className="metric-card bg-secondary/5 border border-secondary/10 shadow-lg shadow-secondary/5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-secondary opacity-80">Active</p>
            <p className="mt-1 display-font text-4xl font-extrabold text-text-main tracking-tighter">{metrics.scheduled}</p>
          </div>
        </div>
      </div>
      {/* Container level glow */}
      <div className="absolute -left-20 -bottom-20 pointer-events-none opacity-5 blur-[100px] w-64 h-64 bg-primary" />
    </div>
  );
}
