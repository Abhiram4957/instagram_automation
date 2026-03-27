import { CheckCircle2, Circle } from 'lucide-react';

const checkpointLabels = {
  script_generated: 'Script Generated',
  approved: 'Approved',
  edited: 'Edited',
  scheduled: 'Scheduled',
  posted: 'Posted',
};

export function LogsTracker({ log, onToggleCheckpoint }) {
  const checkpoints = log?.checkpoints || {};
  const history = [...(log?.history || [])].reverse().slice(0, 5);

  return (
    <div className="panel">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="field-label">Progress</p>
          <h3 className="mt-2 font-display text-2xl text-ink">Logs Tracker</h3>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {Object.entries(checkpointLabels).map(([key, label]) => {
          const isDone = checkpoints[key]?.done;

          return (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate/10 bg-paper/60 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-mint" />
                ) : (
                  <Circle className="h-5 w-5 text-slate/40" />
                )}
                <div>
                  <p className="font-medium text-ink">{label}</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-slate/55">
                    {isDone ? 'Completed' : 'Pending'}
                  </p>
                </div>
              </div>
              <input
                checked={Boolean(isDone)}
                className="h-4 w-4 accent-ink"
                onChange={() => onToggleCheckpoint(key, !isDone)}
                type="checkbox"
              />
            </label>
          );
        })}
      </div>

      <div className="mt-5 rounded-3xl border border-slate/10 bg-white px-4 py-4">
        <p className="field-label">Recent Activity</p>
        <div className="mt-3 space-y-3">
          {history.length ? (
            history.map((entry, index) => (
              <div
                key={`${entry.type}-${entry.createdAt}-${index}`}
                className="border-b border-slate/8 pb-3 last:border-b-0 last:pb-0"
              >
                <p className="text-sm font-medium text-ink">
                  {checkpointLabels[entry.type]} by {entry.actor?.name || 'System'}
                </p>
                <p className="mt-1 text-sm text-slate/70">{entry.note || 'No note added.'}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate/60">Log events will appear here as the content moves forward.</p>
          )}
        </div>
      </div>
    </div>
  );
}
