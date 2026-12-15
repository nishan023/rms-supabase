import type { ReactNode } from 'react';
import { ReceiptText, Plus, Trash2 } from 'lucide-react';
import type { useCartStore } from '../../store/useCartStore';
import { useMenu } from '../common/useMenu';
import MenuPhoto, { DietMark } from '../common/MenuPhoto';
import MenuSearch from '../common/MenuSearch';
import MenuStatus from '../common/MenuStatus';
import Quantity from '../common/Quantity';

interface Props {
  cart: ReturnType<typeof useCartStore>;
  placing: boolean;
  onSubmit: () => void;
  message?: ReactNode;
  children?: ReactNode;
}

export default function OrderMenu({ cart, placing, onSubmit, message, children }: Props) {
  const { categories, filtered, category, setCategory, search, setSearch, status, retry } = useMenu();
  const { items, addItem, updateQuantity, removeItem, getTotalAmount, getTotalItems } = cart;

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_310px] gap-5 items-start px-4 pt-4 pb-24 lg:pb-6 xl:px-6 xl:pt-6">
      <section className="min-w-0">
        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 mb-4">
          <MenuSearch value={search} onChange={setSearch} />
          <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}
            className="min-w-0 h-11 text-sm rounded-lg border border-slate-200 bg-white px-3 outline-brand">
            <option value="">All categories</option>
            {categories.filter(c => c.items.length > 0).map(c =>
              <option key={c.categoryId} value={c.categoryName}>{c.categoryName}</option>)}
          </select>
        </div>
        <MenuStatus status={status} retry={retry} empty={!filtered.length} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {status === 'ready' && filtered.map(item => {
            const quantity = items.find(line => line.id === item.id)?.quantity;
            return (
              <button key={item.id} onClick={() => addItem(item)} disabled={placing || !item.isAvailable}
                aria-label={`Add ${item.name}`} className="bg-white rounded-xl border border-slate-200 enabled:hover:border-orange-500 text-left overflow-hidden disabled:opacity-60 flex flex-col">
                <div className="relative w-full">
                  <MenuPhoto src={item.image} className="w-full aspect-[1.7]" />
                  {quantity && <span className="absolute top-2 right-2 bg-brand rounded-md text-white text-xs font-semibold px-2 py-1">× {quantity}</span>}
                </div>
                <div className="px-3 pt-3 pb-1 flex gap-1.5 items-center font-semibold text-sm">
                  <DietMark veg={item.isVeg} />{item.name}
                </div>
                <div className="px-3 mb-2 text-xs text-slate-500">{item.category} {item.portion && `· ${item.portion}`}</div>
                <div className="p-3 pt-0 mt-auto w-full flex items-center justify-between gap-1 flex-wrap">
                  <span className="font-semibold text-brand-dark text-sm">Rs. {item.price}</span>
                  {item.isAvailable ? <Plus className="text-orange-600" size={18} /> : <span className="text-xs">Unavailable</span>}
                </div>
              </button>
            );
          })}
        </div>
        {children}
      </section>
      <aside id="ticket" className="lg:sticky lg:top-4 rounded-xl border bg-white p-4 lg:max-h-[calc(100dvh-8rem)] overflow-auto">
        <h2 className="flex items-center gap-2 font-semibold"><ReceiptText size={18} /> Current order ({getTotalItems()})</h2>
        {!items.length && <p className="text-sm text-slate-500 py-8 text-center">Select a dish to start an order.</p>}
        {items.map(item => (
          <div key={item.id} className="border-t mt-4 pt-3 text-sm">
            <div className="flex justify-between gap-2 font-medium"><span>{item.name}</span><span className="whitespace-nowrap">Rs. {item.price * item.quantity}</span></div>
            <div className="flex justify-between items-center mt-2">
              <Quantity name={item.name} value={item.quantity} change={delta => updateQuantity(item.id, delta)} disabled={placing} />
              <button disabled={placing} aria-label={`Remove ${item.name}`} className="p-2 text-slate-500 hover:text-red-600" onClick={() => removeItem(item.id)}><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
        <div className="border-t py-4 mt-4 flex justify-between font-semibold"><span>Total</span>Rs. {getTotalAmount()}</div>
        {message}
        <button disabled={placing || !items.length} onClick={onSubmit} className="w-full bg-orange-600 text-white font-semibold text-sm rounded-lg py-3 disabled:bg-slate-300">
          {placing ? 'Placing order…' : 'Place order'}
        </button>
      </aside>
      {items.length > 0 && <button onClick={() => document.getElementById('ticket')?.scrollIntoView({ block: 'center' })}
        className="lg:hidden fixed z-10 bottom-3 inset-x-4 py-3 px-4 flex justify-between rounded-lg bg-brand text-white font-semibold">
        <span>View order ({getTotalItems()})</span>Rs. {getTotalAmount()}
      </button>}
    </div>
  );
}
