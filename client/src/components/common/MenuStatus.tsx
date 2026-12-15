export default function MenuStatus({ status, retry, empty }: {
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
  empty: boolean;
}) {
  if (status === 'ready' && !empty) return null;
  return (
    <div role="status" className="py-12 text-center text-sm text-slate-500">
      {status === 'loading' ? 'Loading menu…' : status === 'error'
        ? <>Couldn’t load the menu. <button onClick={retry} className="text-brand underline">Try again</button></>
        : 'No menu items found.'}
    </div>
  );
}
