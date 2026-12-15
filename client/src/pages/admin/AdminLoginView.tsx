import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Utensils } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export default function AdminLoginView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(location.state?.from?.pathname || '/admin/dashboard', { replace: true });
    } catch {
      setError('Check your email address and password and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh grid lg:grid-cols-2 text-slate-900 bg-white">
      <div className="flex flex-col px-6 sm:px-12 xl:px-20 py-8 sm:py-12">
        <div className="flex items-center gap-3">
          <img className="rounded-full w-12 h-12" src="/logo.png" alt="" />
          <div className="text-xl font-semibold tracking-tight text-brand">Aaradhya Restaurant</div>
        </div>
        <div className="mx-auto w-full max-w-[380px] my-auto py-14">
          <h1 className="font-semibold text-3xl tracking-tight">Staff sign in</h1>
          <p className="mt-2 mb-8 text-slate-500 text-sm">Sign in to manage orders, tables and the menu.</p>
          <form onSubmit={handleSubmit} className="space-y-5 text-sm">
            <label className="block font-medium">Email address
              <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
                className="block rounded-lg border border-slate-300 w-full px-3 py-3 mt-2 font-normal outline-brand" />
            </label>
            <div>
              <label className="font-medium" htmlFor="password">Password</label>
              <div className="relative mt-2">
                <input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password"
                  value={password} onChange={e => setPassword(e.target.value)}
                  className="block rounded-lg border border-slate-300 w-full pl-3 pr-12 py-3 outline-brand" />
                <button aria-label={show ? 'Hide password' : 'Show password'} type="button" onClick={() => setShow(!show)}
                  className="absolute right-0 top-0 p-3 text-slate-500">{show ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </div>
            </div>
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <button disabled={loading} className="bg-brand hover:bg-brand-dark disabled:opacity-60 rounded-lg py-3 w-full flex items-center justify-center gap-2 text-white font-semibold">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Sign in <ArrowRight size={17} /></>}
            </button>
          </form>
          <Link to="/menu" className="mt-7 flex gap-2 items-center justify-center text-brand hover:underline text-sm font-medium">
            <Utensils size={16} /> View restaurant menu
          </Link>
        </div>
        <footer className="text-xs text-slate-500">Powered by <a className="hover:underline" href="https://leafclutchtech.com.np/">Leafclutch Technologies Pvt. Ltd.</a></footer>
      </div>
      <div className="relative hidden lg:block">
        <img src="/menu/chicken-khana.webp" alt="Nepali chicken khana set" className="absolute inset-0 w-full h-full object-cover" />
      </div>
    </main>
  );
}
