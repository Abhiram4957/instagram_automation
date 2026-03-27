import { X } from 'lucide-react';

export function EliteModal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
      <div 
        className="absolute inset-0 bg-bg-dim/80 backdrop-blur-xl animate-in fade-in duration-500" 
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl panel glass border-primary/20 shadow-[0_0_50px_rgba(192,193,255,0.1)] animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
        <div className="flex items-center justify-between mb-8">
          <h2 className="display-font text-3xl font-extrabold tracking-tighter text-text-main">{title}</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-text-muted hover:text-white transition"
          >
            <X size={20} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
}
