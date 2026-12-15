import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface PhotoProps {
  src?: string;
  alt?: string;
  className: string;
  full?: boolean;
}

export default function MenuPhoto({ src, alt = '', className, full }: PhotoProps) {
  const [failed, setFailed] = useState('');
  const thumb = src?.replace(/^\/menu\/([\w-]+\.webp)$/, '/menu/thumb/$1');
  const url = full || failed === thumb ? src : thumb;
  if (!url || failed === src) {
    return (
      <span className={`inline-flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}>
        <Utensils aria-hidden size={20} />
      </span>
    );
  }
  return (
    <img src={url} alt={alt} className={`object-cover bg-slate-100 ${className}`}
      loading={full ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(url)} />
  );
}

export function DietMark({ veg }: { veg?: boolean | null }) {
  if (veg == null) return null;
  const label = veg ? 'Vegetarian' : 'Non-vegetarian';
  return (
    <span title={label} role="img" aria-label={label}
      className={`inline-grid h-3.5 w-3.5 shrink-0 place-items-center rounded-sm border ${veg ? 'border-green-700' : 'border-red-700'}`}>
      <span className={`h-[7px] w-[7px] rounded-full ${veg ? 'bg-green-700' : 'bg-red-700'}`} />
    </span>
  );
}
