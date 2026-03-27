const statusClasses = {
  draft: 'bg-sand/50 text-slate',
  approved: 'bg-mint/25 text-slate',
  edited: 'bg-coral/15 text-slate',
  scheduled: 'bg-ink text-paper',
  posted: 'bg-slate text-paper',
  queued: 'bg-sand/50 text-slate',
  posting: 'bg-ink text-paper',
  failed: 'bg-coral/20 text-coral',
  retry_scheduled: 'bg-coral/15 text-slate',
  cancelled: 'bg-slate/10 text-slate',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={[
        'inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em]',
        statusClasses[status] || 'bg-paper text-slate',
      ].join(' ')}
    >
      {String(status || 'unknown').replace('_', ' ')}
    </span>
  );
}
