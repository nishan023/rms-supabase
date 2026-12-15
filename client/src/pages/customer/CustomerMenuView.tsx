import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Check, Eye, EyeOff, LayoutGrid, MapPin, Plus, ShoppingBag, Star, Trash2, X } from 'lucide-react';
import { lookupTableApi } from '../../api/admin';
import type { GroupAccess, TableCheckout } from '../../api/orders';
import { useCustomerOrderStore, type CustomerOrder } from '../../store/useCustomerOrderStore';
import { useCustomerCartStore } from '../../store/useCustomerCartStore';
import type { MenuItem } from '../../types/menu';
import { useMenu } from '../../components/common/useMenu';
import MenuPhoto, { DietMark } from '../../components/common/MenuPhoto';
import MenuSearch from '../../components/common/MenuSearch';
import MenuStatus from '../../components/common/MenuStatus';
import Quantity from '../../components/common/Quantity';

export default function CustomerMenuView() {
  const tableId = useParams().tableId?.toUpperCase();
  return <MenuForTable key={tableId} tableId={tableId} />;
}

function MenuForTable({ tableId }: { tableId?: string }) {
  const [params] = useSearchParams();
  const { categories, filtered, category, setCategory, search, setSearch, status, retry, items } = useMenu();
  const { createOrder } = useCustomerOrderStore();
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, getTotalAmount, getTotalItems } = useCustomerCartStore();
  const [vegOnly, setVegOnly] = useState(false);
  const [specials, setSpecials] = useState(false);
  const [detail, setDetail] = useState<MenuItem | null>(null);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [placing, setPlacing] = useState(false);
  const [seatingCode, setSeatingCode] = useState('');
  const [checkout, setCheckout] = useState<TableCheckout>();
  const [saved, setSaved] = useState<GroupAccess>();
  const [showCode, setShowCode] = useState(false);
  const lookup = useRef(0);
  const remembered = checkout?.mode === 'join' && saved?.version === checkout.version;
  const [checkoutError, setCheckoutError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  const visible = filtered.filter(item => (!vegOnly || item.isVeg) && (!specials || item.isSpecial));
  const sections = categories.filter(c => c.items.length > 0);
  const count = getTotalItems();
  const total = getTotalAmount();
  const location = tableId ? `Table ${tableId.toUpperCase()}` : 'Online order';

  async function checkTable() {
    if (!tableId) return;
    const request = ++lookup.current;
    setCheckout(undefined);
    setShowCode(false);
    setSeatingCode('');
    try {
      const { checkout: next } = await lookupTableApi(tableId);
      if (request !== lookup.current) return;
      if (!next) throw new Error('Missing table status');
      setCheckout(next);
      if (next.mode !== 'join' || next.version !== saved?.version) setSaved(undefined);
    } catch (error) {
      if (request === lookup.current) {
        setCheckoutError(isAxiosError(error) && error.response?.data?.message || 'Could not check your table.');
      }
    }
  }

  function openCart() {
    setCheckoutError('');
    setOrder(null);
    setDetail(null);
    if (count) void checkTable();
    dialog.current?.showModal();
  }

  async function placeOrder() {
    if (!cart.length || placing) return;
    if (tableId && (!checkout || checkout.mode === 'closed')) return;
    const code = remembered && saved ? saved.code : seatingCode;
    if (tableId && !/^[0-9]{4,}$/.test(code)) {
      setCheckoutError('Enter at least 4 digits using numbers only.');
      return;
    }
    setCheckoutError('');
    setPlacing(true);
    try {
      const result = await createOrder({
        items: cart,
        customerType: tableId ? 'DINE_IN' : 'ONLINE',
        tableCode: tableId?.toUpperCase(),
        seating: checkout && { code, version: checkout.version },
        customerName: params.get('name') || undefined,
        mobileNumber: params.get('phone') || undefined,
      });
      if (result) {
        if (result.checkout?.mode === 'join') setSaved({ code, version: result.checkout.version });
        setSeatingCode('');
        setShowCode(false);
        setOrder(result);
        clearCart();
      }
    } catch (error) {
      setCheckoutError(isAxiosError(error) && error.response?.data?.message ||
        'Could not place your order. Check your connection and try again.');
      if (tableId && isAxiosError(error) && error.response?.status === 403) {
        setSaved(undefined);
        await checkTable();
      }
    } finally {
      setPlacing(false);
    }
  }

  function action(item: MenuItem) {
    const quantity = cart.find(line => line.id === item.id)?.quantity;
    return quantity ? (
      <Quantity name={item.name} value={quantity} change={delta => updateQuantity(item.id, delta)} />
    ) : (
      <button aria-label={item.isAvailable ? `Add ${item.name}` : `${item.name} unavailable`}
        onClick={() => addToCart(item)} disabled={!item.isAvailable}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-4 h-9 text-sm text-white font-semibold hover:bg-brand-dark disabled:bg-slate-100 disabled:text-slate-500">
        {item.isAvailable ? <><Plus size={16} />Add</> : 'Unavailable'}
      </button>
    );
  }

  function reset() {
    setSearch('');
    setCategory('');
    setVegOnly(false);
    setSpecials(false);
    window.scrollTo(0, 0);
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-x-1 sm:gap-x-6 gap-y-3 px-4 sm:px-7 py-3.5">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="" className="rounded-full h-9 w-9 min-[360px]:h-11 min-[360px]:w-11 sm:h-12 sm:w-12" />
            <div>
              <h1 className="text-sm min-[360px]:text-base sm:text-xl font-semibold tracking-tight text-brand-dark">Aaradhya Restaurant</h1>
              <p className="text-xs flex gap-1 items-center text-slate-500"><MapPin size={13} />{location}</p>
            </div>
          </div>
          <div className="order-3 w-full md:w-auto md:order-none md:flex-1 md:max-w-lg">
            <MenuSearch value={search} onChange={value => { setSearch(value); window.scrollTo(0, 0); }} />
          </div>
          <button aria-label={`View cart, ${count} items`} onClick={openCart} className="flex items-center gap-2 px-3 sm:px-4 h-11 text-white bg-brand hover:bg-brand-dark rounded-lg text-sm font-medium">
            <ShoppingBag size={18} /><span className="hidden sm:inline">Your order</span>
            <span className="text-xs bg-white text-brand rounded-full min-w-5 px-1 leading-5 font-bold">{count}</span>
          </button>
        </div>
      </header>
      <main className="mx-auto flex flex-col lg:flex-row max-w-[1360px] gap-4 lg:gap-8 px-4 sm:px-7 pt-4 lg:pt-8 pb-28">
        <aside className="lg:sticky lg:top-24 lg:w-60 shrink-0 lg:self-start lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
          <h2 className="hidden lg:block text-xs uppercase tracking-[.12em] font-semibold text-slate-500 mb-4 pl-2">Categories</h2>
          <nav aria-label="Menu categories" className="flex overflow-auto lg:flex-col gap-2 lg:gap-1">
            {[{ categoryId: '', categoryName: '', image: undefined }, ...sections].map(c => (
              <button key={c.categoryId} aria-pressed={category === c.categoryName}
                className={`shrink-0 flex items-center gap-2.5 p-2 pr-3 rounded-lg text-sm font-medium text-left ${category === c.categoryName ? 'bg-brand text-white' : 'bg-white lg:bg-transparent text-slate-700 hover:bg-slate-100'}`}
                onClick={() => { setCategory(c.categoryName); window.scrollTo(0, 0); }}>
                {c.categoryId ? <MenuPhoto src={c.image} className="w-8 h-8 rounded-full shrink-0" />
                  : <LayoutGrid className="w-8 h-8 p-1.5" />}
                {c.categoryName || 'All items'}
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2 justify-between items-center mb-5">
            <h2 className="text-lg min-[380px]:text-2xl font-semibold tracking-tight">{search.trim() ? 'Search results' : category || 'Our menu'}</h2>
            <div className="flex gap-2">
              <button aria-label="Veg only" aria-pressed={vegOnly} onClick={() => setVegOnly(!vegOnly)}
                className="flex items-center gap-2 text-sm font-medium bg-white px-3 py-2 border rounded-lg aria-pressed:border-green-700 aria-pressed:bg-green-50">
                <DietMark veg /> Veg only
              </button>
              <button aria-pressed={specials} onClick={() => setSpecials(!specials)}
                className="flex items-center gap-2 text-sm font-medium bg-white px-3 py-2 border rounded-lg aria-pressed:border-orange-600 aria-pressed:bg-orange-50">
                <Star size={15} className="text-orange-600" /> Specials
              </button>
            </div>
          </div>
          <MenuStatus status={status} retry={retry} empty={!visible.length} />
          {status === 'ready' && !visible.length && items.length > 0 &&
            <button className="block mx-auto text-brand underline" onClick={reset}>Clear filters</button>}
          {status === 'ready' && sections.map(section => {
            const dishes = visible.filter(item => item.category === section.categoryName);
            if (!dishes.length) return null;
            return (
              <section key={section.categoryId} className="mb-8">
                {!category && <h3 className="mb-3 flex items-center gap-3 text-base font-semibold text-brand-dark">
                  {section.categoryName}<span className="flex-1 border-t border-slate-200" />
                </h3>}
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                  {dishes.map(item => (
                    <article key={item.id} className="flex sm:flex-col overflow-hidden bg-white rounded-xl border border-slate-200">
                      <button aria-label={`View ${item.name}`} className="relative w-[32%] sm:w-full shrink-0 sm:aspect-[1.85] group overflow-hidden"
                        onClick={() => { setDetail(item); setOrder(null); dialog.current?.showModal(); }}>
                        <MenuPhoto src={item.image} alt={item.name} className={`absolute inset-0 w-full h-full motion-safe:transition-transform group-hover:scale-105 ${item.isAvailable ? '' : 'grayscale'}`} />
                        {item.isSpecial && <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-1 bg-white rounded text-xs font-medium">
                          <Star size={13} className="fill-orange-500 text-orange-500" /> Special
                        </span>}
                      </button>
                      <div className="flex-1 flex flex-col p-3 sm:p-4">
                        <h4 className="flex items-center gap-2 text-base font-semibold leading-tight">
                          <DietMark veg={item.isVeg} />{item.name}
                        </h4>
                        <p className="mt-1.5 mb-3 text-[13px] leading-5 text-slate-500">{item.description || item.category}</p>
                        <div className="mt-auto flex flex-wrap gap-2 justify-between items-center">
                          <div><span className="font-semibold text-brand-dark">Rs. {item.price}</span>
                            {item.portion && <span className="text-xs text-slate-500 block min-[390px]:inline min-[390px]:ml-2">{item.portion}</span>}
                          </div>
                          {action(item)}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      {count > 0 && <div className="sm:hidden fixed bottom-0 inset-x-0 px-4 py-3 bg-white border-t">
        <button className="flex justify-between w-full bg-brand text-white px-4 py-3 rounded-lg font-semibold" onClick={openCart}>
          <span>View order ({count})</span><span>Rs. {total}</span>
        </button>
      </div>}

      <dialog ref={dialog} aria-label={detail?.name || 'Your order'} onCancel={e => { if (placing) e.preventDefault(); }}
        className="w-[calc(100%-2rem)] max-w-lg rounded-2xl backdrop:bg-slate-950/50 text-slate-900">
        <button aria-label="Close" onClick={() => dialog.current?.close()} disabled={placing}
          className="absolute top-3 right-3 bg-white rounded-full p-2 z-10 hover:bg-slate-100"><X size={20} /></button>
        {detail ? <>
          <MenuPhoto src={detail.image} full alt={detail.name} className="w-full max-h-[48dvh]" />
          <div className="p-5">
            <h2 className="font-semibold text-xl flex items-center gap-2"><DietMark veg={detail.isVeg} /> {detail.name}</h2>
            <p className="mt-2 text-sm text-slate-600">{detail.description || detail.category}</p>
            <div className="mt-5 flex items-center justify-between">
              <div className="font-semibold text-brand">Rs. {detail.price} <span className="text-xs font-normal text-slate-500">{detail.portion}</span></div>
              {action(detail)}
            </div>
          </div>
        </> : order ? (
          <div className="p-6">
            <Check className="text-green-700" size={28} />
            <h2 className="font-semibold text-xl mt-3">Order received</h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">{location} · #{order.orderNumber || order.orderId.slice(0, 8)}</p>
            {order.checkout?.mode === 'join' && <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              Your group can use the same code until {new Date(order.checkout.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} or until the bill closes.
            </p>}
            {order.items.map(line => {
              const item = items.find(i => i.id === line.menuItemId);
              return <div key={line.menuItemId} className="flex justify-between text-sm py-1">
                <span>{line.quantity} × {item?.name || 'Item'}</span>
                {item && <span>Rs. {item.price * line.quantity}</span>}
              </div>;
            })}
            <div className="flex justify-between font-semibold border-t my-4 pt-3">Total <span>Rs. {order.totalAmount}</span></div>
            <button className="bg-brand w-full rounded-lg text-white py-3" onClick={() => dialog.current?.close()}>Back to menu</button>
          </div>
        ) : (
          <div className="p-5">
            <h2 className="font-semibold text-xl">Your order</h2>
            <p className="text-slate-500 text-sm mb-4">{location}</p>
            {!count && <p className="text-sm py-5">Your cart is empty.</p>}
            {cart.map(item => (
              <div key={item.id} className="flex gap-3 items-start border-t py-4">
                <MenuPhoto src={item.image} className="w-16 h-16 rounded-lg" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm mb-2">{item.name}</div>
                  <Quantity name={item.name} value={item.quantity} disabled={placing} change={delta => updateQuantity(item.id, delta)} />
                </div>
                <div className="text-right text-sm font-semibold">
                  Rs. {item.price * item.quantity}
                  <button className="block ml-auto p-2 mt-2 text-slate-500" aria-label={`Remove ${item.name}`} disabled={placing} onClick={() => removeFromCart(item.id)}>
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
            {count > 0 && <form onSubmit={event => { event.preventDefault(); void placeOrder(); }}>
              <div className="border-t py-4 flex justify-between font-semibold">Total <span>Rs. {total}</span></div>
              {tableId && (!checkout ? (
                <div className="mb-4 text-sm text-slate-600" role="status">
                  {checkoutError ? <button type="button" className="text-brand underline" onClick={() => { setCheckoutError(''); void checkTable(); }}>Check table again</button> : 'Checking table…'}
                </div>
              ) : checkout.mode === 'closed' ? (
                <p className="text-sm text-slate-700 mb-4" role="status">Guest ordering is closed for this bill. Please ask staff to add your items.</p>
              ) : remembered ? (
                <div className="flex justify-between items-center mb-4 text-sm">
                  <span>Using your group code for {tableId}</span>
                  <button type="button" disabled={placing} className="font-medium text-brand underline"
                    onClick={() => { setSeatingCode(''); setSaved(undefined); }}>Change</button>
                </div>
              ) : (
                <div className="mb-4">
                  <label htmlFor="seating-code" className="font-semibold text-sm">
                    {checkout.mode === 'create' ? 'Choose a group code' : 'Enter your group code'}
                  </label>
                  <p id="seating-help" className="text-sm text-slate-600 mt-1">
                    {checkout.mode === 'create'
                      ? 'Pick 4 or more digits. Share them only with your group to order for the next 2 hours.'
                      : 'Use the code chosen by the first person who ordered at this table.'}
                  </p>
                  <div className="relative mt-2">
                    <input id="seating-code" aria-describedby="seating-help" autoComplete="off" inputMode="numeric"
                      type={showCode ? 'text' : 'password'} disabled={placing} value={seatingCode} placeholder="4 or more digits"
                      onChange={event => { setSeatingCode(event.target.value); setCheckoutError(''); }}
                      className="w-full pl-3 pr-12 h-12 rounded-lg border border-slate-300 outline-brand font-mono tracking-[.18em] placeholder:font-sans placeholder:tracking-normal" />
                    <button type="button" onClick={() => setShowCode(!showCode)} aria-label={showCode ? 'Hide code' : 'Show code'}
                      className="absolute inset-y-0 right-0 px-4 text-slate-500">
                      {showCode ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              ))}
              {checkoutError && checkout?.mode !== 'closed' && <p role="alert" className="mb-3 text-sm text-red-700">{checkoutError}</p>}
              <button type="submit" disabled={placing || (!!tableId && (!checkout || checkout.mode === 'closed'))} className="w-full py-3 bg-brand text-white rounded-lg font-semibold disabled:opacity-60">{placing ? 'Placing order…' : 'Place order'}</button>
              {!tableId && !params.get('phone') && <Link className="block text-center text-brand mt-3 text-sm underline" to="/Online">Add your contact details</Link>}
            </form>}
          </div>
        )}
      </dialog>
    </div>
  );
}
