export type Department = "KITCHEN" | "DRINK" | "BAKERY" | "HUKKA";

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  department: Department;
  category: string;
  quantity?: number;
  image?: string;
  description?: string;
  portion?: string;
  isVeg?: boolean | null;
  isAvailable: boolean;
  isSpecial: boolean;
  prepTime?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MenuCategory {
  categoryId: string;
  categoryName: string;
  image?: string;
  items: Omit<MenuItem, "category">[];
}
