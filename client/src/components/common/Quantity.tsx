import { Minus, Plus } from 'lucide-react';

export default function Quantity({ name, value, change, disabled }: {
  name: string;
  value: number;
  change: (amount: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="inline-flex items-center rounded-lg bg-brand text-white text-sm font-semibold tabular-nums">
      <button aria-label={`Decrease ${name}`} className="p-2.5" disabled={disabled} onClick={() => change(-1)}><Minus size={16} /></button>
      <span className="min-w-5 text-center">{value}</span>
      <button aria-label={`Increase ${name}`} className="p-2.5" disabled={disabled} onClick={() => change(1)}><Plus size={16} /></button>
    </div>
  );
}
