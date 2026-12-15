import { Menu } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import AdminSidebar from './AdminSidebar';

export default function ToggleSideBar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="lg:hidden" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu size={22} />
      </button>
      {open && createPortal(
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/50" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
          <button autoFocus className="absolute inset-0" aria-label="Dismiss" onClick={() => setOpen(false)} />
          <div className="relative w-fit"><AdminSidebar onClose={() => setOpen(false)} /></div>
        </div>,
        document.body
      )}
    </>
  );
}
