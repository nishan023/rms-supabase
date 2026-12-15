import { BarChart3, ClipboardList, LayoutDashboard, LogOut, Package, QrCode, ReceiptText, UserRound, Users, Utensils, X } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { clearStaffDrafts } from '../../store/useCartStore';

const sections = [
  { title: 'Service', links: [
    { path: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: 'orders', icon: ClipboardList, label: 'Orders' },
    { path: 'walk-in-customer', icon: Users, label: 'Walk-in customers' },
    { path: 'menu', icon: Utensils, label: 'Menu' },
    { path: 'generate-qr', icon: QrCode, label: 'Tables & QR codes' },
  ] },
  { title: 'Management', links: [
    { path: 'inventory', icon: Package, label: 'Inventory' },
    { path: 'credit', icon: ReceiptText, label: 'Credit ledger' },
    { path: 'reports', icon: BarChart3, label: 'Reports' },
  ] },
];

export default function AdminSidebar({ onClose }: { onClose?: () => void }) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <aside className="w-60 flex flex-col bg-slate-800 text-white h-dvh">
      <div className="flex items-center gap-3 px-5 h-[78px] shrink-0 border-b border-slate-700">
        <img src="/logo.png" alt="" className="w-10 h-10 rounded-full" />
        <div>
          <div className="font-semibold text-lg leading-6">Aaradhya</div>
          <div className="text-xs text-slate-300">Restaurant</div>
        </div>
        {onClose && <button aria-label="Close navigation" onClick={onClose} className="ml-auto p-1"><X size={18} /></button>}
      </div>
      <nav className="flex-1 overflow-auto p-3">
        {sections.map(section => (
          <div key={section.title} className="mb-6 space-y-1">
            <h2 className="px-3 pt-3 pb-2 uppercase text-slate-400 text-[11px] tracking-[.14em] font-semibold">{section.title}</h2>
            {section.links.map(({ path, icon: Icon, label }) => (
              <NavLink key={path} to={`/admin/${path}`} onClick={onClose}
                className={({ isActive }) => {
                  const active = isActive || (path === 'walk-in-customer' && pathname === '/admin/walk-in-order')
                    || (path === 'orders' && pathname === '/admin/create-order');
                  return `flex items-center gap-3 text-sm font-medium px-3 py-3 rounded-lg ${active ? 'bg-orange-600 text-white' : 'text-slate-200 hover:bg-slate-700'}`;
                }}>
                <Icon size={18} />{label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 px-4 py-5 border-t border-slate-700">
        <UserRound size={18} className="shrink-0 text-slate-300" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium capitalize">{user?.role || 'Admin'}</div>
          <div title={user?.email} className="text-xs text-slate-300 truncate">{user?.email}</div>
        </div>
        <button title="Sign out" aria-label="Sign out" className="p-2 hover:bg-slate-700 rounded"
          onClick={() => { clearStaffDrafts(); logout(); navigate('/admin/login'); }}>
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
