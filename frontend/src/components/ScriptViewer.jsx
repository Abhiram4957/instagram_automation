import { useState } from 'react';

import { Bot, CheckCheck, Clapperboard, Save, Sparkles } from 'lucide-react';

import { formatDateInput, formatDateTime } from '../utils/date';
import { StatusBadge } from './StatusBadge';

const emptyScript = {
  inference_note: '',
  trend_analysis: {
    topic: '',
    hook_style: '',
    content_format: '',
    hashtags: [],
    video_duration: '',
  },
  script: {
    hook: '',
    content_points: ['', '', ''],
    cta: '',
    full_narrative: '',
  },
  post_optimization: {
    caption: '',
    hashtags: [],
    best_post_time: '',
  },
  sources: [],
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const normalizeScript = (scriptJson) => {
  const input = scriptJson ? clone(scriptJson) : {};

  return {
    ...clone(emptyScript),
    ...input,
    trend_analysis: {
      ...clone(emptyScript.trend_analysis),
      ...(input.trend_analysis || {}),
      hashtags: input.trend_analysis?.hashtags || [],
    },
    script: {
      ...clone(emptyScript.script),
      ...(input.script || {}),
      content_points:
        input.script?.content_points?.length > 0
          ? input.script.content_points
          : clone(emptyScript.script.content_points),
    },
    post_optimization: {
      ...clone(emptyScript.post_optimization),
      ...(input.post_optimization || {}),
      hashtags: input.post_optimization?.hashtags || [],
    },
    sources: input.sources || [],
  };
};

const joinTags = (tags = []) => tags.join(', ');
const splitTags = (value) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

export function ScriptViewer({
  content,
  onSaveVersion,
  onStatusChange,
  onSaveMediaUrl,
  onRequestImprovements,
  onOptimizeSchedule,
  onSaveSchedule,
  busyAction,
}) {
  if (!content) {
    return (
      <div className="panel flex min-h-[32rem] items-center justify-center text-center glass border-primary/10 relative overflow-hidden group">
        <div className="max-w-md relative z-10 animate-in fade-in zoom-in duration-700">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary shadow-xl shadow-primary/5">
            <Sparkles className="h-10 w-10" />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Script Viewer</p>
          <h3 className="mt-3 display-font text-3xl font-extrabold text-text-main">No draft selected</h3>
          <p className="mt-4 text-sm leading-7 text-text-muted">
            Generate a script from the dashboard chat or choose an existing content item to edit,
            version, schedule, and prepare for posting.
          </p>
        </div>
        <div className="absolute -right-20 -bottom-20 pointer-events-none opacity-10 blur-[100px] w-64 h-64 bg-primary group-hover:opacity-20 transition-opacity duration-700" />
      </div>
    );
  }

  return (
    <ScriptEditor
      busyAction={busyAction}
      content={content}
      onOptimizeSchedule={onOptimizeSchedule}
      onRequestImprovements={onRequestImprovements}
      onSaveMediaUrl={onSaveMediaUrl}
      onSaveSchedule={onSaveSchedule}
      onSaveVersion={onSaveVersion}
      onStatusChange={onStatusChange}
    />
  );
}

function ScriptEditor({
  content,
  onSaveVersion,
  onStatusChange,
  onSaveMediaUrl,
  onRequestImprovements,
  onOptimizeSchedule,
  onSaveSchedule,
  busyAction,
}) {
  const [title, setTitle] = useState(content.title || '');
  const [draft, setDraft] = useState(() => normalizeScript(content.scriptJson));
  const [mediaUrl, setMediaUrl] = useState(content.finalMediaUrl || '');
  const [manualSchedule, setManualSchedule] = useState(
    formatDateInput(content.schedule?.scheduledFor || content.recommendedPostAt),
  );

  const updateTrendField = (field, value) => {
    setDraft((current) => ({
      ...current,
      trend_analysis: {
        ...current.trend_analysis,
        [field]: value,
      },
    }));
  };

  const updateScriptField = (field, value) => {
    setDraft((current) => ({
      ...current,
      script: {
        ...current.script,
        [field]: value,
      },
    }));
  };

  const updateContentPoint = (index, value) => {
    setDraft((current) => ({
      ...current,
      script: {
        ...current.script,
        content_points: current.script.content_points.map((point, pointIndex) =>
          pointIndex === index ? value : point,
        ),
      },
    }));
  };

  const updateOptimizationField = (field, value) => {
    setDraft((current) => ({
      ...current,
      post_optimization: {
        ...current.post_optimization,
        [field]: value,
      },
    }));
  };

  return (
    <div className="panel glass relative flex flex-col overflow-hidden border-primary/5">
      <div className="flex flex-col gap-6 border-b border-white/5 pb-8 md:flex-row md:items-start md:justify-between relative z-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-lg bg-secondary/10 text-secondary">
              <Clapperboard className="h-4 w-4" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Structured Draft</p>
            <StatusBadge status={content.status} />
          </div>
          <input
            className="display-font w-full border-0 bg-transparent p-0 text-3xl font-extrabold text-text-main placeholder:opacity-20 focus:ring-0 selection:bg-primary/30 sm:text-4xl"
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
          <p className="text-xs font-medium text-text-muted opacity-60 flex items-center gap-2">
            <span>Version {content.version}</span>
            <span className="h-1 w-1 rounded-full bg-outline/40" />
            <span>Updated {formatDateTime(content.updatedAt)}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            className="secondary-button"
            onClick={() => onStatusChange('approved')}
            type="button"
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Approve & Lock
          </button>
          <button
            className="primary-button"
            onClick={() => onSaveVersion({ title, scriptJson: draft })}
            type="button"
          >
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-8 grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_360px] xl:items-start">
        <div className="min-w-0 space-y-8">
          <section className="glass p-6 border-white/5 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Bot className="h-4 w-4" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary opacity-80">Trend Analysis</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Topic</p>
                <input
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                  onChange={(event) => updateTrendField('topic', event.target.value)}
                  value={draft.trend_analysis.topic}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Hook Style</p>
                <input
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                  onChange={(event) => updateTrendField('hook_style', event.target.value)}
                  value={draft.trend_analysis.hook_style}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Format</p>
                <input
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                  onChange={(event) => updateTrendField('content_format', event.target.value)}
                  value={draft.trend_analysis.content_format}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Duration</p>
                <input
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                  onChange={(event) => updateTrendField('video_duration', event.target.value)}
                  value={draft.trend_analysis.video_duration}
                />
              </div>
            </div>
            <div className="pt-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Trend Hashtags</p>
              <input
                className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-primary transition focus:border-primary/40 hover:bg-white/10 font-medium"
                onChange={(event) => updateTrendField('hashtags', splitTags(event.target.value))}
                value={joinTags(draft.trend_analysis.hashtags)}
              />
            </div>
          </section>

          <section className="glass p-6 border-white/5 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-primary">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-80">Script Core</p>
            </div>
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Hook (The Attention Grabber)</p>
                <textarea
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10 min-h-24 resize-none"
                  onChange={(event) => updateScriptField('hook', event.target.value)}
                  value={draft.script.hook}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Key Content Points</p>
                <div className="space-y-3">
                  {draft.script.content_points.map((point, index) => (
                    <textarea
                      key={`point-${index}`}
                      className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10 min-h-20 resize-none"
                      onChange={(event) => updateContentPoint(index, event.target.value)}
                      value={point}
                    />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Call to Action</p>
                <textarea
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10 min-h-24 resize-none"
                  onChange={(event) => updateScriptField('cta', event.target.value)}
                  value={draft.script.cta}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-secondary opacity-60 mb-2">Full Narrative Script</p>
                <textarea
                  className="w-full rounded-xl border border-primary/20 bg-primary/5 px-5 py-5 text-sm font-medium leading-relaxed text-text-main transition focus:border-primary/40 hover:bg-primary/10 min-h-64 resize-none selection:bg-primary/30"
                  onChange={(event) => updateScriptField('full_narrative', event.target.value)}
                  placeholder="The agent will generate a cohesive narrative script here..."
                  value={draft.script.full_narrative}
                />
              </div>
            </div>
          </section>

          <section className="glass p-6 border-white/5 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
                <Clapperboard className="h-4 w-4" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-80">Post Optimization</p>
            </div>
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">AI-Generated Caption</p>
                <textarea
                  className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10 min-h-32 resize-none"
                  onChange={(event) => updateOptimizationField('caption', event.target.value)}
                  value={draft.post_optimization.caption}
                />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Strategic Hashtags</p>
                  <input
                    className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-primary transition focus:border-primary/40 hover:bg-white/10 font-bold"
                    onChange={(event) =>
                      updateOptimizationField('hashtags', splitTags(event.target.value))
                    }
                    value={joinTags(draft.post_optimization.hashtags)}
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-2">Best Posting Window</p>
                  <input
                    className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                    onChange={(event) =>
                      updateOptimizationField('best_post_time', event.target.value)
                    }
                    value={draft.post_optimization.best_post_time}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-8 xl:sticky xl:top-28">
          <section className="glass p-6 border-white/5 space-y-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Scheduling</p>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-text-muted opacity-60">Recommended slot:</span>
                <span className="font-bold text-primary">
                  {content.recommendedPostTime || draft.post_optimization.best_post_time || 'None'}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pb-4 border-b border-white/5">
                <span className="text-text-muted opacity-60">Locked date:</span>
                <span className="font-bold text-text-main">
                  {content.schedule?.scheduledFor
                    ? formatDateTime(content.schedule.scheduledFor)
                    : 'Unscheduled'}
                </span>
              </div>
            </div>
            <div className="space-y-4">
              <button
                className="secondary-button w-full shadow-lg"
                onClick={onOptimizeSchedule}
                type="button"
              >
                {busyAction === 'schedule-optimize' ? 'Analyzing window...' : 'Ask AI For Best Time'}
              </button>
              <input
                className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                onChange={(event) => setManualSchedule(event.target.value)}
                type="datetime-local"
                value={manualSchedule}
              />
              <button
                className="primary-button w-full"
                onClick={() => onSaveSchedule(manualSchedule)}
                type="button"
              >
                Confirm Post Time
              </button>
            </div>
          </section>

          <section className="glass p-6 border-white/5 space-y-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Media Finalization</p>
            <div className="space-y-4">
              <input
                className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10"
                onChange={(event) => setMediaUrl(event.target.value)}
                placeholder="Paste final media URL"
                value={mediaUrl}
              />
              <button
                className="secondary-button w-full"
                onClick={() => onSaveMediaUrl(mediaUrl)}
                type="button"
              >
                Link Video Resource
              </button>
              <button
                className="primary-button w-full bg-gradient-to-r from-secondary to-secondary-glow text-white shadow-secondary/20"
                onClick={() => onRequestImprovements(mediaUrl)}
                type="button"
              >
                {busyAction === 'suggest-improvements' ? 'AI Reviewing...' : 'Run QC Check'}
              </button>
            </div>
          </section>

          {content.improvementSuggestions ? (
            <section className="glass p-6 border-secondary/20 bg-secondary/5 space-y-4 animate-in slide-in-from-right-4 duration-500">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary">Quality Control Report</p>
              <p className="text-sm leading-relaxed text-text-main font-medium italic">
                "{content.improvementSuggestions.summary || 'Suggestions received from the agent.'}"
              </p>
              <ul className="space-y-2">
                {(content.improvementSuggestions.suggestions || []).map((suggestion) => (
                  <li key={suggestion} className="flex gap-2 text-xs text-text-muted leading-relaxed">
                    <span className="text-secondary tracking-widest font-bold">»</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="glass p-6 border-white/5 space-y-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Internal AI Reasoning</p>
            <p className="text-xs leading-relaxed text-text-muted opacity-60 bg-white/5 p-4 rounded-xl border border-white/5 italic">
              {draft.inference_note || 'No inference note attached to this script.'}
            </p>
          </section>

          <section className="glass p-6 border-white/5 space-y-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Research Sources</p>
            <div className="space-y-2">
              {draft.sources.length ? (
                draft.sources.map((source) => (
                  <a
                    key={source}
                    className="block truncate rounded-xl border border-white/5 bg-white/5 px-4 py-3 text-[10px] text-text-muted hover:border-primary/40 hover:text-primary transition-all font-mono"
                    href={source}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {source}
                  </a>
                ))
              ) : (
                <p className="text-xs text-text-muted opacity-40 italic text-center py-4">No sources attached.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
