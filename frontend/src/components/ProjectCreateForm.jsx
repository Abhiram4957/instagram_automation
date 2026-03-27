import { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAppAuth } from '../providers/auth-context';

export function ProjectCreateForm({ onCreated }) {
  const auth = useAppAuth();
  const [form, setForm] = useState({
    name: '',
    instagramHandle: '',
    description: '',
    timezone: 'Asia/Kolkata',
  });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/projects', {
        method: 'POST',
        body: form
      }, auth);
      onCreated();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-text-muted opacity-60 mb-2 block">Brand Name</label>
          <input
            className="w-full rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-text-main focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none"
            placeholder="e.g. Neon Curator"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-text-muted opacity-60 mb-2 block">Instagram Handle</label>
          <input
            className="w-full rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm font-bold text-primary focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none"
            placeholder="@neon_curator"
            value={form.instagramHandle}
            onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
          />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-text-muted opacity-60 mb-2 block">Strategy Notes</label>
          <textarea
            className="w-full rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-text-main focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none min-h-[100px] resize-none"
            placeholder="Describe the aesthetic and goals..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </div>
      <button 
        type="submit" 
        disabled={busy}
        className="primary-button w-full py-4 text-lg"
      >
        {busy ? 'Initializing Workspace...' : 'Deploy Project Core'}
      </button>
    </form>
  );
}
