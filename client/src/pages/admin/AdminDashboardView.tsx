import { useEffect } from 'react';
import { ArrowRight, ClipboardList, Plus, ReceiptText, Users, Utensils, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import ToggleSideBar from '../../components/admin/ToggleSideBar';
import { useOrderStore } from '../../store/useOrderStore';
import { useMenu } from '../../components/common/useMenu';
import MenuPhoto from '../../components/common/MenuPhoto';
import MenuStatus from '../../components/common/MenuStatus';

export default function AdminDashboardView() {
  const { orders, fetchOrders, initializeRealtime, historyOrders, fetchHistory, error, isLoading } = useOrderStore();
  const { items, status, retry } = useMenu();
  const specials = items.filter(item => item.isSpecial);

  useEffect(() => {
    fetchOrders();
    fetchHistory();
    return initializeRealtime();
  }, [fetchOrders, fetchHistory, initializeRealtime]);

  const recent = [...orders].sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')).slice(0, 8);

  const todaysRevenue = [...orders, ...historyOrders].reduce((acc, order) => {
    const dateObj = new Date(order.createdAt || order.updatedAt || '');
    const today = new Date();
    const isToday = dateObj.getDate() === today.getDate() &&
      dateObj.getMonth() === today.getMonth() &&
      dateObj.getFullYear() === today.getFullYear();

    if (!isToday) return acc;

    let cash = Number(order.cashAmount || 0);
    const online = Number(order.onlineAmount || 0);
    const credit = Number(order.creditAmount || 0);

    // Logic to handle anonymous credit as cash (matching AdminOrdersView)
    if (credit > 0 && !order.customerId) {
      cash += credit;
    }

    // Only add realized payments (Cash + Online)
    // If mixed, cash and online are added. Credit part is ignored.
    return acc + cash + online;
  }, 0);

  const occupied = new Set(orders.filter(o => !o.table?.tableType || o.table.tableType === 'PHYSICAL')
    .map(o => o.tableNumber).filter(code => code && !/^(ONLINE|WALK)/i.test(code)));
  const stats = [
    { label: 'Today’s revenue', value: 'Rs. ' + todaysRevenue.toLocaleString('en-IN'), icon: Wallet, to: 'reports' },
    { label: 'Active orders', value: orders.length, icon: ReceiptText, to: 'orders' },
    { label: 'Tables occupied', value: occupied.size, icon: Users, to: 'orders' },
    { label: 'Menu items', value: status === 'ready' ? items.length : '—', icon: Utensils, to: 'menu' },
  ];

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="bg-white border-b px-4 sm:px-7 min-h-[78px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <ToggleSideBar />
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Dashboard</h1>
        </div>
        <Link to="/admin/walk-in-customer" className="inline-flex items-center gap-1.5 text-sm font-medium bg-orange-600 hover:bg-orange-700 text-white px-3 py-2.5 rounded-lg">
          <Plus size={17} /> Walk-in order
        </Link>
      </header>
      <div className="px-4 sm:px-7 py-6">
        <div className="flex flex-wrap justify-between gap-2 items-center mb-4">
          <h2 className="font-semibold text-lg tracking-tight">Service overview</h2>
          <time className="text-sm text-slate-500">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</time>
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">Some order data could not be loaded.</p>}
        <div className="grid grid-cols-2 xl:grid-cols-4 bg-white border rounded-xl overflow-hidden">
          {stats.map(({ label, value, icon: Icon, to }, index) => (
            <Link to={`/admin/${to}`} key={label} className="p-4 sm:p-6 border-b xl:border-b-0 odd:border-r xl:border-r last:border-r-0 hover:bg-slate-50">
              <div className="flex gap-2 items-center text-slate-500 text-sm">
                <Icon size={17} className="text-brand shrink-0" />{label}
              </div>
              <div className="mt-3 text-xl sm:text-2xl font-semibold tracking-tight tabular-nums">{index < 3 && (error || isLoading) ? '—' : value}</div>
            </Link>
          ))}
        </div>
        <div className="grid xl:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)] items-start gap-5 mt-6">
          <section className="bg-white rounded-xl border">
            <div className="px-5 py-4 border-b flex justify-between items-center">
              <h2 className="font-semibold">Active orders</h2>
              <Link to="/admin/orders" className="text-brand font-medium text-sm flex items-center gap-1">View all <ArrowRight size={15} /></Link>
            </div>
            {!recent.length && <div className="flex flex-col items-center py-16 text-slate-500 text-sm gap-3">
              <ClipboardList size={30} strokeWidth={1.5} />
              {isLoading ? 'Loading orders…' : error ? 'Orders unavailable' : 'No active orders'}
            </div>}
            {recent.map(order => (
              <Link key={order.id} to="/admin/orders" className="flex items-center justify-between gap-3 px-5 py-4 border-b last:border-0 hover:bg-slate-50 text-sm">
                <div>
                  <p className="font-semibold">#{order.orderNumber || order.id.slice(-6).toUpperCase()}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {order.table?.tableType === 'ONLINE' ? 'Online' : order.table?.tableType === 'WALK_IN' || !order.tableNumber ? 'Walk-in' : `Table ${order.tableNumber}`}
                    {order.customerName && ` · ${order.customerName}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">Rs. {order.totalAmount}</p>
                  <p className="text-xs mt-1 capitalize text-slate-600">{order.status}</p>
                </div>
              </Link>
            ))}
          </section>
          <section className="bg-white rounded-xl border">
            <div className="px-5 py-4 border-b flex justify-between items-center">
              <h2 className="font-semibold">Today’s specials</h2>
              <Link to="/admin/menu" className="text-brand font-medium text-sm flex items-center gap-1">Manage <ArrowRight size={15} /></Link>
            </div>
            <MenuStatus status={status} retry={retry} empty={false} />
            {status === 'ready' && !specials.length && <p className="p-5 text-sm text-slate-500">Star a dish in Menu to feature it here.</p>}
            {specials.map(item => (
              <div key={item.id} className="flex items-center gap-3 px-5 py-3 border-b last:border-0">
                <MenuPhoto src={item.image} className="w-14 h-12 rounded-lg shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.isAvailable ? item.category : 'Unavailable'}</p>
                </div>
                <span className="text-sm font-semibold">Rs. {item.price}</span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
