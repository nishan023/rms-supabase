import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMenu } from '../../components/common/useMenu';
import MenuStatus from '../../components/common/MenuStatus';
import MenuItemForm from '../../components/admin/MenuItemForm';

export default function AdminAddMenuView() {
  const navigate = useNavigate();
  const { status, retry, categories } = useMenu();
  const back = () => navigate('/admin/menu');

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="bg-white border-b px-4 sm:px-7 min-h-[78px] flex items-center gap-4">
        <button aria-label="Back to menu" onClick={back}><ArrowLeft size={20} /></button>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Add menu item</h1>
      </header>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <MenuStatus status={status} retry={retry} empty={false} />
        {status === 'ready' && <div className="p-5 sm:p-7 bg-white border rounded-xl">
          {categories.length ? <MenuItemForm onClose={back} /> :
            <button onClick={back} className="text-brand underline">Return to Menu to add a category first.</button>}
        </div>}
      </div>
    </div>
  );
}
