import { TrendingUp } from 'lucide-react';

export function TrendTicker({ insight }) {
  return (
    <div className="panel glass border-primary/20 bg-primary/[0.02]">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10 text-primary">
          <TrendingUp size={18} />
        </div>
        <h3 className="display-font text-xl font-bold">Trend Intelligence</h3>
      </div>
      
      {insight ? (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-700">
          <div className="p-4 rounded-xl bg-white/5 border border-white/5">
            <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Current Viral Hook</p>
            <p className="text-sm font-medium leading-relaxed italic">"{insight.hook_concept}"</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                <p className="text-[10px] font-bold text-text-muted opacity-40 uppercase mb-1">Duration</p>
                <p className="text-xs font-bold">{insight.target_duration}</p>
             </div>
             <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                <p className="text-[10px] font-bold text-text-muted opacity-40 uppercase mb-1">Audio Class</p>
                <p className="text-xs font-bold">{insight.audio_type}</p>
             </div>
          </div>
        </div>
      ) : (
        <div className="py-10 text-center opacity-20 border-2 border-dashed border-white/5 rounded-2xl">
           <p className="text-xs font-bold uppercase tracking-widest italic">Awaiting Agent Research...</p>
        </div>
      )}
    </div>
  );
}
