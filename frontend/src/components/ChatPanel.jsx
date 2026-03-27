import { Bot, Sparkles, Wand2 } from 'lucide-react';
import { useState } from 'react';

const actionOptions = [
  { value: 'generate-script', label: 'Generate Script', needsContent: false },
  { value: 'analyze-trends', label: 'Analyze Trends', needsContent: false },
  { value: 'schedule-optimize', label: 'Optimize Schedule', needsContent: true },
  { value: 'suggest-improvements', label: 'Suggest Improvements', needsContent: true },
];

const placeholders = {
  'generate-script': 'Describe the reel angle, campaign goal, or audience pain point.',
  'analyze-trends': 'Ask for trend research tied to this project or niche.',
  'schedule-optimize': 'Optional extra context for scheduling, like launch timing or region.',
  'suggest-improvements': 'Paste the final media URL or add editing context for the AI.',
};

export function ChatPanel({ messages, onRunAction, busyAction, project, selectedContent }) {
  const [action, setAction] = useState('generate-script');
  const [prompt, setPrompt] = useState('');

  const selectedAction = actionOptions.find((option) => option.value === action) || actionOptions[0];

  const disabledReason = !project
    ? 'Select a project first.'
    : selectedAction.needsContent && !selectedContent
      ? 'Select a content draft first.'
      : '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (disabledReason) {
      return;
    }

    await onRunAction({ action, prompt });
    setPrompt('');
  };

  return (
    <div className="panel glass relative flex min-h-[42rem] flex-col overflow-hidden border-primary/10 shadow-2xl">
      <div className="relative z-10 flex flex-col gap-5 border-b border-white/5 pb-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-primary/10 p-2 text-primary">
              <Bot className="h-4 w-4" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">
              AI Control Room
            </p>
          </div>
          <div>
            <h2 className="display-font text-3xl font-extrabold text-text-main">
              Create and steer your next draft
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-text-muted">
              Use the agent for idea generation, trend research, schedule optimization, or a quick
              quality pass before publishing.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
          <div className="rounded-2xl border border-primary/15 bg-primary/10 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary opacity-80">
              Current Project
            </p>
            <p className="mt-2 truncate text-sm font-semibold text-text-main">
              {project?.name || 'Select a project first'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
              Active Draft
            </p>
            <p className="mt-2 truncate text-sm font-semibold text-text-main">
              {selectedContent ? `${selectedContent.title} (v${selectedContent.version})` : 'No draft selected'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-8 rounded-[28px] border border-white/5 bg-black/20 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap gap-2 border-b border-white/5 pb-4">
          {actionOptions.map((option) => (
            <button
              key={option.value}
              className={[
                'rounded-xl px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-300',
                action === option.value
                  ? 'bg-primary text-bg-dim shadow-lg shadow-primary/20'
                  : 'border border-outline/20 bg-white/5 text-text-muted hover:border-primary/30 hover:bg-white/10',
              ].join(' ')}
              onClick={() => setAction(option.value)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex max-h-[28rem] flex-col gap-4 overflow-y-auto pr-1 custom-scrollbar">
          {messages.map((message) => (
            <div
              key={message.id}
              className={[
                'max-w-[90%] rounded-3xl px-5 py-4 text-sm leading-relaxed transition-all animate-in slide-in-from-bottom-2 duration-300',
                message.role === 'user'
                  ? 'self-end border border-primary/20 bg-primary/10 text-primary shadow-lg shadow-primary/5'
                  : 'self-start border border-white/5 bg-white/5 text-text-muted backdrop-blur-sm',
              ].join(' ')}
            >
              <p
                className={`mb-2 text-[10px] font-bold uppercase tracking-[0.2em] ${
                  message.role === 'user' ? 'text-primary' : 'text-secondary'
                }`}
              >
                {message.label}
              </p>
              <p className="font-medium leading-7">{message.content}</p>
            </div>
          ))}
        </div>
      </div>

      <form className="relative z-10 mt-8 space-y-4" onSubmit={handleSubmit}>
        <textarea
          className="min-h-36 w-full rounded-3xl border border-outline/20 bg-white/5 px-5 py-4 text-sm text-text-main shadow-inner transition-all hover:bg-white/10 focus:border-primary/40"
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={placeholders[action]}
          rows={6}
          value={prompt}
        />

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.5fr)_auto_auto]">
          <select
            className="w-full cursor-pointer appearance-none rounded-2xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition hover:bg-white/10 focus:border-primary/40"
            onChange={(event) => setAction(event.target.value)}
            value={action}
          >
            {actionOptions.map((option) => (
              <option key={option.value} value={option.value} className="bg-bg-dim text-text-main">
                {option.label}
              </option>
            ))}
          </select>
          <button
            className="secondary-button whitespace-nowrap"
            onClick={() => setPrompt('')}
            type="button"
          >
            Clear Out
          </button>
          <button
            className="primary-button relative overflow-hidden whitespace-nowrap"
            disabled={Boolean(disabledReason) || busyAction === action}
            type="submit"
          >
            <span>{busyAction === action ? 'Agent Running...' : 'Execute Task'}</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Selected Action
            </div>
            <p className="mt-2 text-sm font-semibold text-text-main">{selectedAction.label}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-60">
              <Wand2 className="h-3.5 w-3.5 text-secondary" />
              Prompt Guidance
            </div>
            <p className="mt-2 text-sm text-text-muted">
              {selectedAction.needsContent
                ? 'This action works best when a draft is already selected in the library.'
                : 'Describe the audience, objective, or content angle for stronger results.'}
            </p>
          </div>
        </div>

        {disabledReason ? (
          <div className="flex items-center gap-2 rounded-2xl border border-secondary/20 bg-secondary/10 p-4 animate-in fade-in zoom-in duration-300">
            <div className="h-1.5 w-1.5 rounded-full bg-secondary shadow-[0_0_8px_rgba(255,176,205,0.6)]" />
            <p className="text-xs font-bold uppercase tracking-wide text-secondary">{disabledReason}</p>
          </div>
        ) : null}
      </form>

      <div className="absolute -left-20 -top-20 h-64 w-64 bg-primary/10 blur-[100px]" />
      <div className="absolute -bottom-16 right-0 h-56 w-56 bg-secondary/10 blur-[110px]" />
    </div>
  );
}
