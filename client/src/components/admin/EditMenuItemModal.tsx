import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { MenuItem } from '../../types/menu';
import MenuItemForm from './MenuItemForm';

export default function EditMenuItemModal({ item, onClose, onDelete }: {
  item: MenuItem;
  onClose: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label="Edit menu item" onCancel={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl p-5 sm:p-6 backdrop:bg-slate-950/50">
      <button aria-label="Close editor" onClick={onClose} className="absolute top-4 right-4 p-1 text-slate-500">
        <X size={20} />
      </button>
      <MenuItemForm item={item} onClose={onClose} onDelete={onDelete} />
    </dialog>
  );
}
