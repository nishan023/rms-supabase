import { create } from 'zustand';
import type { CartItem } from '../types/cart';
import type { MenuItem } from '../types/menu';

// A table and a walk-in ticket can both have an unfinished order.
const useDrafts = create<{ [ticket: string]: CartItem[] }>(() => ({}));
const emptyCart: CartItem[] = [];

export function useCartStore(ticket: string) {
  const items = useDrafts(state => state[ticket] ?? emptyCart);

  function change(update: (current: CartItem[]) => CartItem[]) {
    useDrafts.setState(state => {
      const next = { ...state };
      const updated = update(state[ticket] ?? emptyCart);
      if (updated.length) next[ticket] = updated;
      else delete next[ticket];
      return next;
    }, true);
  }

  function addItem(item: MenuItem) {
    change(current => current.some(line => line.id === item.id)
      ? current.map(line => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...current, { ...item, quantity: 1 }]);
  }

  function updateQuantity(id: string, delta: number) {
    change(current => current.map(line => line.id === id ? { ...line, quantity: line.quantity + delta } : line)
      .filter(line => line.quantity > 0));
  }

  return {
    items, addItem, updateQuantity,
    removeItem: (id: string) => change(current => current.filter(line => line.id !== id)),
    clearCart: () => change(() => []),
    getTotalAmount: () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    getTotalItems: () => items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

export function clearStaffDrafts() {
  useDrafts.setState({}, true);
}
