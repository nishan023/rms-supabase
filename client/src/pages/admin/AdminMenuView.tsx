import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, LayoutGrid, List, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';
import ToggleSideBar from '../../components/admin/ToggleSideBar';
import EditMenuItemModal from '../../components/admin/EditMenuItemModal';
import ConfirmModal from '../../components/common/ConfirmModal';
import MenuPhoto, { DietMark } from '../../components/common/MenuPhoto';
import MenuSearch from '../../components/common/MenuSearch';
import MenuStatus from '../../components/common/MenuStatus';
import { useMenu } from '../../components/common/useMenu';
import { useMenuStore } from '../../store/useMenuStore';
import type { MenuItem } from '../../types/menu';

const layouts = [
  { value: 'list', label: 'List', icon: List },
  { value: 'tiles', label: 'Tiles', icon: LayoutGrid },
] as const;
type Layout = typeof layouts[number]['value'];
const layoutKey = 'rms.admin.menu.layout';

function savedLayout(): Layout {
  try {
    return localStorage.getItem(layoutKey) === 'tiles' ? 'tiles' : 'list';
  } catch {
    return 'list';
  }
}

export default function AdminMenuView() {
  const { categories, items, filtered, search, setSearch, category, setCategory, status, retry } = useMenu();
  const { toggleAvailability, toggleSpecial, addCategory, deleteMenuItem } = useMenuStore();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState<MenuItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');
  const [layout, setLayout] = useState<Layout>(savedLayout);
  const categoryDialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [categoryError, setCategoryError] = useState('');

  const visible = filtered.filter(item => {
    if (filter === 'special') return item.isSpecial;
    if (filter === 'available') return item.isAvailable;
    if (filter === 'unavailable') return !item.isAvailable;
    return true;
  });

  function changeLayout(next: Layout) {
    setLayout(next);
    try {
      localStorage.setItem(layoutKey, next);
    } catch {
      // Keep switching available when the browser blocks storage.
    }
  }

  function renderSpecial(item: MenuItem) {
    return (
      <button className="block mx-auto p-2 rounded-lg hover:bg-orange-50" aria-label={`Special for ${item.name}`} aria-pressed={item.isSpecial}
        title={item.isSpecial ? 'Remove from specials' : 'Mark as special'} onClick={() => toggleSpecial(item.id, !item.isSpecial)}>
        <Star size={19} className={item.isSpecial ? 'fill-amber-400 text-amber-500' : 'text-slate-400'} />
      </button>
    );
  }

  function renderAvailability(item: MenuItem) {
    return (
      <button role="switch" aria-checked={item.isAvailable} aria-label={`Availability of ${item.name}`}
        title={item.isAvailable ? 'Mark unavailable' : 'Mark available'}
        onClick={() => toggleAvailability(item.id, !item.isAvailable)} className="inline-flex items-center gap-2 p-1">
        <span className={`block w-9 h-[22px] rounded-full p-[3px] ${item.isAvailable ? 'bg-green-600' : 'bg-slate-300'}`}>
          <span className={`block h-4 w-4 bg-white rounded-full transition-transform ${item.isAvailable ? 'translate-x-[14px]' : ''}`} />
        </span>
        <span className={`text-xs ${layout === 'list' ? 'md:hidden' : 'hidden [@container(min-width:216px)]:inline'}`}>
          {item.isAvailable ? 'Available' : 'Unavailable'}
        </span>
      </button>
    );
  }

  function renderActions(item: MenuItem) {
    return (
      <>
        <button className="p-2 text-slate-500 hover:bg-slate-100 hover:text-brand rounded-md" aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}><Pencil size={16} /></button>
        <button className="p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 rounded-md" aria-label={`Delete ${item.name}`} onClick={() => setDeleting(item)}><Trash2 size={16} /></button>
      </>
    );
  }

  async function createCategory(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCategoryError('');
    setBusy(true);
    try {
      await addCategory(name.trim());
      categoryDialog.current?.close();
      setName('');
    } catch (error) {
      setCategoryError(isAxiosError(error) && error.response?.data?.message || 'Unable to add category.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteMenuItem(deleting.id);
      setDeleting(null);
    } catch (error) {
      toast.error(isAxiosError(error) && error.response?.data?.message || 'Could not delete this item.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="h-dvh flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b px-4 sm:px-7 min-h-[78px] py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ToggleSideBar />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Menu</h1>
        </div>
        <div className="flex gap-2 text-sm font-medium">
          <button aria-label="Add category" onClick={() => categoryDialog.current?.showModal()} className="flex gap-2 items-center rounded-lg border border-slate-200 hover:bg-slate-50 px-3 py-2.5">
            <FolderPlus size={16} /><span className="hidden sm:inline">Add category</span><span className="hidden min-[370px]:inline sm:!hidden">Category</span>
          </button>
          <Link to="/admin/menu/add" className="flex items-center gap-1.5 px-3 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
            <Plus size={17} /> Add item
          </Link>
        </div>
      </header>
      <section className="flex-1 min-h-0 overflow-auto px-4 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-3">
          <MenuSearch value={search} onChange={setSearch} />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <select aria-label="Category" className="min-w-0 md:max-w-52 px-3 h-11 bg-white border border-slate-200 rounded-lg outline-brand" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map(c => <option value={c.categoryName} key={c.categoryId}>{c.categoryName}</option>)}
            </select>
            <select aria-label="Availability and specials" className="min-w-0 px-3 h-11 bg-white border border-slate-200 rounded-lg outline-brand" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="">All items</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="special">Today’s specials</option>
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm text-slate-500 mb-3 gap-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3">
            <span><strong className="font-semibold text-slate-900">{visible.length}</strong> of {items.length} items</span>
            <span className="text-xs sm:text-sm sm:border-l sm:pl-3">{items.filter(item => item.isAvailable).length} available · {items.filter(item => item.isSpecial).length} specials</span>
          </div>
          <div role="group" aria-label="Menu layout" className="inline-flex shrink-0 gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {layouts.map(({ value, label, icon: Icon }) => (
              <button key={value} aria-pressed={layout === value} onClick={() => changeLayout(value)}
                className="flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 aria-pressed:bg-brand aria-pressed:text-white">
                <Icon size={16} aria-hidden />{label}
              </button>
            ))}
          </div>
        </div>
        {status !== 'ready' || !visible.length ? (
          <div className="bg-white rounded-xl border border-slate-200">
            <MenuStatus status={status} retry={retry} empty={!visible.length} />
          </div>
        ) : layout === 'tiles' ? (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 xl:gap-4">
            {visible.map(item => (
              <article key={item.id} className="flex flex-col min-w-0 rounded-xl border border-slate-200 bg-white [container-type:inline-size]">
                <div className="relative">
                  <MenuPhoto src={item.image} className="block w-full aspect-[16/10] rounded-t-xl" />
                  <div className="absolute top-2 right-2 rounded-lg bg-white shadow-sm">{renderSpecial(item)}</div>
                </div>
                <div className="flex-1 flex flex-col p-3 xl:p-4 [overflow-wrap:anywhere]">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{item.category} · <span className="capitalize">{item.department.toLowerCase()}</span></span>
                    <DietMark veg={item.isVeg} />
                  </div>
                  <button onClick={() => setEditing(item)} className="mt-1 mb-2 text-left text-sm xl:text-base font-semibold hover:text-brand">
                    {item.name}
                  </button>
                  <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-semibold text-brand tabular-nums">Rs. {item.price}</span>
                    {item.portion && <span className="text-xs text-slate-500">{item.portion}</span>}
                  </div>
                </div>
                <div className="flex items-center justify-between px-2 xl:px-3 py-2 border-t border-slate-100">
                  {renderAvailability(item)}
                  <div className="flex">{renderActions(item)}</div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="hidden md:table-header-group uppercase text-[11px] tracking-wider text-slate-500">
                <tr>
                  <th className="pl-5 py-4 font-semibold">Item</th>
                  <th className="hidden xl:table-cell px-2 font-semibold">Category</th>
                  <th className="px-2 text-right font-semibold">Price</th>
                  <th className="px-2 text-center font-semibold">Special</th>
                  <th className="px-2 text-center font-semibold">Available</th>
                  <th className="pr-5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group divide-y md:border-t divide-slate-100">
                {visible.map(item => (
                  <tr key={item.id} className="grid grid-cols-[auto_1fr_auto] gap-y-2 p-3 md:table-row hover:bg-slate-50">
                    <td className="col-span-2 md:py-3 md:pl-5">
                      <div className="flex items-center gap-3">
                        <MenuPhoto src={item.image} className="w-14 h-14 sm:w-[72px] sm:h-[54px] rounded-lg shrink-0" />
                        <div>
                          <button onClick={() => setEditing(item)} className="text-left hover:text-brand font-semibold flex gap-2 items-center">
                            {item.name}<DietMark veg={item.isVeg} />
                          </button>
                          <p className="text-xs text-slate-500 mt-1">
                            <span className="xl:hidden">{item.category} · </span>
                            <span className="capitalize">{item.department.toLowerCase()}</span>
                            {item.portion && ` · ${item.portion}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden xl:table-cell px-2 text-slate-600">{item.category}</td>
                    <td className="text-right font-semibold tabular-nums whitespace-nowrap self-center pl-2 md:px-2">Rs. {item.price}</td>
                    <td className="md:text-center md:px-2">{renderSpecial(item)}</td>
                    <td className="md:text-center px-2 self-center">{renderAvailability(item)}</td>
                    <td className="md:pr-3 text-right whitespace-nowrap">{renderActions(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {editing && <EditMenuItemModal item={editing} onClose={() => setEditing(null)}
        onDelete={() => { setDeleting(editing); setEditing(null); }} />}
      <ConfirmModal isOpen={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete}
        title="Delete menu item?" message={`Remove ${deleting?.name} from the menu? This cannot be undone.`} confirmLabel="Delete item" isLoading={busy} />
      <dialog ref={categoryDialog} aria-label="Add category" onClose={() => setCategoryError('')} className="p-6 rounded-xl w-[calc(100%-2rem)] max-w-md backdrop:bg-slate-950/50">
        <h2 className="font-semibold text-xl mb-4">Add category</h2>
        <form onSubmit={createCategory}>
          <label className="text-sm text-slate-600">Category name
            <input required value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full p-3 border rounded-lg outline-brand" />
          </label>
          {categoryError && <p className="text-red-700 mt-2 text-sm" role="alert">{categoryError}</p>}
          <div className="mt-6 flex justify-end text-sm gap-3">
            <button type="button" onClick={() => categoryDialog.current?.close()} className="px-4">Cancel</button>
            <button className="px-4 py-2.5 bg-orange-600 text-white rounded-lg disabled:opacity-50" disabled={!name.trim() || busy}>Save category</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
