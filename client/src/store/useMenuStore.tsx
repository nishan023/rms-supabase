import { create } from 'zustand';
import toast from 'react-hot-toast';
import type { MenuCategory, MenuItem } from '../types/menu';
import * as api from '../api/menu';

interface MenuStore {
  categories: MenuCategory[];
  items: MenuItem[];
  fetchAll: () => Promise<void>;
  addItem: (data: api.MenuInput) => Promise<void>;
  updateMenuItem: (id: string, data: Partial<api.MenuInput>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  toggleAvailability: (id: string, isAvailable: boolean) => Promise<void>;
  toggleSpecial: (id: string, isSpecial: boolean) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

export const useMenuStore = create<MenuStore>((set, get) => ({
  categories: [],
  items: [],

  fetchAll: async () => {
    const categories = await api.fetchMenuItems();
    const items = categories.flatMap(category => category.items.map(item => ({
      ...item,
      price: Number(item.price),
      category: category.categoryName,
    })));
    set({ categories, items });
  },

  addCategory: async name => {
    await api.addCategory(name);
    await get().fetchAll();
    toast.success('Category added');
  },

  updateCategory: async (id, name) => {
    await api.updateCategory(id, name);
    await get().fetchAll();
    toast.success('Category updated');
  },

  deleteCategory: async id => {
    await api.deleteCategory(id);
    await get().fetchAll();
    toast.success('Category deleted');
  },

  addItem: async data => {
    await api.addMenuItem(data);
    await get().fetchAll();
    toast.success('Menu item added');
  },

  updateMenuItem: async (id, data) => {
    await api.updateMenuItem(id, data);
    await get().fetchAll();
    toast.success('Menu item updated');
  },

  deleteMenuItem: async id => {
    await api.deleteMenuItem(id);
    set(state => ({ items: state.items.filter(i => i.id !== id) }));
    toast.success('Menu item deleted');
  },

  toggleAvailability: async (id, isAvailable) => {
    try {
      const { menuItem } = await api.updateMenuItemAvailability(id, isAvailable);
      set(state => ({
        items: state.items.map(i => i.id === id ? { ...i, isAvailable: menuItem.isAvailable } : i),
      }));
      toast.success(menuItem.isAvailable ? 'Marked available' : 'Marked unavailable');
    } catch {
      toast.error('Failed to update availability');
    }
  },

  toggleSpecial: async (id, isSpecial) => {
    try {
      const { menuItem } = await api.toggleSpecial(id, isSpecial);
      set(state => ({
        items: state.items.map(i => i.id === id ? { ...i, isSpecial: menuItem.isSpecial } : i),
      }));
      toast.success(menuItem.isSpecial ? 'Added to today’s specials' : 'Removed from today’s specials');
    } catch {
      toast.error('Failed to update specials');
    }
  },
}));
