import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { KeyRound, X } from 'lucide-react';
import api from '../../api/axios';

interface SeatingState {
  orderId: string | null;
  generation: string;
  seating: { expiresAt: string } | null;
}

interface Props {
  table: { id: string; tableCode: string };
  onClose: () => void;
}

export default function SeatingDialog({ table, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<SeatingState>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const path = `/tables/${table.id}/seating`;

  useEffect(() => {
    dialog.current?.showModal();
    const controller = new AbortController();
    api.get<SeatingState>(path, { signal: controller.signal })
      .then(({ data }) => setState(data))
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load this table.');
      });
    return () => controller.abort();
  }, [path]);

  useEffect(() => {
    if (!state?.seating) return;
    const timeout = window.setTimeout(() => {
      setState({ ...state, seating: null });
      setConfirm(false);
    }, Math.max(0, Date.parse(state.seating.expiresAt) - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [state]);

  async function revoke() {
    if (!state?.seating || busy) return;
    setBusy(true);
    try {
      const { data } = await api.post<SeatingState>(path, {
        action: 'revoke', orderId: state.orderId, generation: state.generation,
      });
      setState(data);
      setConfirm(false);
    } catch (err) {
      setError(isAxiosError(err) && err.response?.data?.message || 'Reopen this table to check its current code.');
    } finally {
      setBusy(false);
    }
  }

  const current = state?.seating;
  const primary = 'w-full bg-brand hover:bg-brand-dark disabled:opacity-50 text-white rounded-lg font-semibold text-sm py-3';

  return (
    <dialog ref={dialog} aria-labelledby="seating-heading" onCancel={e => { if (busy) e.preventDefault(); else onClose(); }}
      className="rounded-xl w-[calc(100%-2rem)] max-w-md p-6 text-slate-900 backdrop:bg-slate-950/50">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 id="seating-heading" className="flex items-center gap-2 text-xl font-semibold">
          <KeyRound size={19} className="text-brand" /> Group code · {table.tableCode}
        </h2>
        <button disabled={busy} onClick={onClose} aria-label="Close seating" className="p-2"><X size={18} /></button>
      </div>
      {error ? <p role="alert" className="text-red-700 text-sm">{error}</p> : !state ? <p>Checking table…</p> : <>
        {state.orderId && <p className="text-sm mb-3 text-slate-500">
          Open bill #{state.orderId.slice(0, 8).toUpperCase()}
        </p>}
        {confirm ? <>
          <p className="mb-5 text-sm">Invalidate the code for {table.tableCode}? Only staff will be able to add items until this bill is closed.</p>
          <button disabled={busy} className="w-full py-3 rounded-lg font-semibold text-sm bg-red-700 text-white disabled:opacity-50" onClick={revoke}>
            {busy ? 'Invalidating…' : 'Confirm invalidation'}
          </button>
          <button disabled={busy} className="w-full text-sm pt-4" onClick={() => setConfirm(false)}>Cancel</button>
        </> : current ? <>
          <p className="text-lg font-semibold">
            Active until {new Date(current.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </p>
          <p className="mt-2 mb-5 text-sm text-slate-600">
            Guests chose a private code at checkout. It expires automatically when the bill is paid or cancelled.
          </p>
          <button className="w-full py-3 border border-red-200 text-sm text-red-700 rounded-lg font-semibold hover:bg-red-50" onClick={() => setConfirm(true)}>Invalidate code</button>
        </> : <>
          <p role="status" className="mb-5 text-sm text-slate-600">
            {state.orderId ? 'No active code. Only staff can add items until this bill is paid or cancelled.'
              : 'The first guest to order chooses a group code at checkout. It stays valid for up to 2 hours.'}
          </p>
          <button className={primary} onClick={onClose}>Done</button>
        </>}
      </>}
    </dialog>
  );
}
