import { Search, X } from 'lucide-react';

export default function MenuSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative flex-1 min-w-0">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
      <input aria-label="Search menu" placeholder="Search dishes or categories" value={value}
        onChange={event => onChange(event.target.value)}
        className="w-full h-11 pl-10 pr-9 border border-slate-200 bg-white rounded-lg text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/10" />
      {value && <button aria-label="Clear search" className="absolute right-0 top-0 p-3 text-slate-500" onClick={() => onChange('')}>
        <X size={18} />
      </button>}
    </div>
  );
}
