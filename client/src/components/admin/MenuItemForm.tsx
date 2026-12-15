import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import type { Department, MenuItem } from '../../types/menu';
import { useMenuStore } from '../../store/useMenuStore';
import MenuPhoto from '../common/MenuPhoto';

const departments: Record<Department, string> = {
  KITCHEN: 'Kitchen', DRINK: 'Drink', BAKERY: 'Bakery', HUKKA: 'Hukka',
};

interface Props {
  item?: MenuItem;
  onClose: () => void;
  onDelete?: () => void;
}

const field = 'block mt-1.5 rounded-lg border border-slate-300 bg-white w-full px-3 py-2.5 font-normal outline-brand';

export default function MenuItemForm({ item, onClose, onDelete }: Props) {
  const { categories, addItem, updateMenuItem } = useMenuStore();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    if (!name) return setError('Enter an item name.');
    const diet = form.get('diet');
    const data = {
      name,
      categoryId: String(form.get('category')),
      department: form.get('department') as Department,
      price: Number(form.get('price')),
      isVeg: diet === 'none' ? null : diet === 'veg',
      isAvailable: form.has('available'),
      isSpecial: form.has('special'),
    };
    setSaving(true);
    setError('');
    try {
      if (item) await updateMenuItem(item.id, data);
      else await addItem(data);
      onClose();
    } catch (err) {
      setError(isAxiosError(err) && err.response?.data?.message || 'Unable to save this item.');
    } finally {
      setSaving(false);
    }
  }

  const category = categories.find(c => c.categoryName === item?.category);
  return (
    <form onSubmit={save} className="text-sm font-medium text-slate-800">
      {item && <div className="flex gap-3 items-center mb-5">
        <MenuPhoto src={item.image} className="w-20 h-16 rounded-lg" />
        <div>
          <h2 className="text-xl font-semibold">Edit menu item</h2>
          <p className="text-slate-500 text-xs mt-1">{item.portion || item.category}</p>
        </div>
      </div>}
      <fieldset disabled={saving} className="space-y-4">
        <label className="block">Item name
          <input required name="name" className={field} defaultValue={item?.name} placeholder="Chicken Jhol Momo" />
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>Category
            <select required name="category" className={field} defaultValue={category?.categoryId || ''}>
              <option disabled value="">Select category</option>
              {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
            </select>
          </label>
          <label>Department
            <select name="department" className={field} defaultValue={item?.department || 'KITCHEN'}>
              {Object.entries(departments).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </label>
          <label>Price (Rs.)
            <input required name="price" type="number" defaultValue={item?.price} min={0} step="0.01" className={field} />
          </label>
          <label>Food type
            <select name="diet" className={field} defaultValue={!item || item.isVeg ? 'veg' : item.isVeg === false ? 'nonveg' : 'none'}>
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-vegetarian</option>
              <option value="none">Unspecified</option>
            </select>
          </label>
        </div>
        <div className="flex gap-x-6 gap-y-2 flex-wrap pt-2">
          <label className="inline-flex gap-2 items-center">
            <input name="available" type="checkbox" defaultChecked={item?.isAvailable ?? true} className="accent-brand w-4 h-4" />Available
          </label>
          <label className="inline-flex gap-2 items-center">
            <input name="special" type="checkbox" defaultChecked={item?.isSpecial} className="accent-orange-600 w-4 h-4" />Today’s special
          </label>
        </div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-2 justify-end pt-5 border-t">
          {onDelete && <button type="button" onClick={onDelete} className="text-red-700 mr-auto px-1">Delete</button>}
          <button type="button" onClick={onClose} className="border rounded-lg px-3">Cancel</button>
          <button type="submit" className="rounded-lg py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white">
            {saving ? 'Saving…' : item ? 'Save changes' : 'Add item'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
