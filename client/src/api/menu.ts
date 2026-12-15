import api from './axios';
import type { MenuCategory, MenuItem } from '../types/menu';

export type MenuInput = Pick<MenuItem, 'name' | 'price' | 'department' | 'isAvailable' | 'isSpecial' | 'isVeg'> & {
  categoryId: string;
};

type Category = { id: string; name: string };
type ItemResponse = { menuItem: Omit<MenuItem, 'category'> & { category: Category } };

export async function addMenuItem(data: MenuInput) {
  return (await api.post<ItemResponse>('/menu/admin', data)).data;
}

export async function updateMenuItem(id: string, data: Partial<MenuInput>) {
  return (await api.put<ItemResponse>(`/menu/admin/${id}`, data)).data;
}

export async function deleteMenuItem(id: string) {
  await api.delete(`/menu/admin/${id}`);
}

export async function fetchMenuItems(): Promise<MenuCategory[]> {
  const { data } = await api.get<{ menu: MenuCategory[] }>('/menu');
  return data.menu;
}

export async function fetchCategories() {
  const { data } = await api.get<{ categories: Category[] }>('/menu/admin/category');
  return data.categories;
}

export async function addCategory(name: string) {
  return (await api.post('/menu/admin/category', { name })).data;
}

export async function updateCategory(id: string, name: string) {
  return (await api.put(`/menu/admin/category/${id}`, { name })).data;
}

export async function deleteCategory(id: string) {
  return (await api.delete(`/menu/admin/category/${id}`)).data;
}

export async function updateMenuItemAvailability(id: string, isAvailable: boolean) {
  return (await api.patch<ItemResponse>(`/menu/admin/${id}/availability`, { isAvailable })).data;
}

export async function toggleSpecial(id: string, isSpecial: boolean) {
  return (await api.patch<ItemResponse>(`/menu/admin/${id}/special`, { isSpecial })).data;
}
