import { useCallback, useEffect, useState } from 'react';
import { useMenuStore } from '../../store/useMenuStore';

export function useMenu() {
  const { items, categories, fetchAll } = useMenuStore();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const load = useCallback(() => {
    fetchAll().then(() => setStatus('ready'), () => setStatus('error'));
  }, [fetchAll]);
  useEffect(load, [load]);
  function retry() {
    setStatus('loading');
    load();
  }

  const query = search.trim().toLowerCase();
  const filtered = items.filter(item =>
    (!category || category === item.category) &&
    (item.name + ' ' + item.category).toLowerCase().includes(query)
  );

  return { items, categories, filtered, category, setCategory, search, setSearch, status, retry };
}
