import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catalog, normalizeName } from '../src/menu/catalog.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL before seeding the menu.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function seedMenu() {
    return prisma.$transaction(async tx => {
        const categories = await tx.menuCategory.findMany({ select: { id: true, name: true } });
        const items = await tx.menuItem.findMany({ select: { id: true, name: true, categoryId: true } });

        // Reuse categories already entered by staff, including case or spacing differences.
        const matched = catalog.map(section => ({
            section,
            categoryId: categories.find(c => c.id === section.id)?.id
                ?? categories.find(c => normalizeName(c.name) === normalizeName(section.name))?.id
                ?? section.id,
        }));

        const addedCategories = await tx.menuCategory.createMany({
            data: matched.filter(({ section, categoryId }) => section.id === categoryId)
                .map(({ section }) => ({ id: section.id, name: section.name })),
            skipDuplicates: true,
        });

        // Names are not unique in the schema. Never replace an existing dish or reset a price.
        const missing = matched.flatMap(({ section, categoryId }) => section.items
            .filter(dish => !items.some(item => item.id === dish.id ||
                (item.categoryId === categoryId && normalizeName(item.name) === normalizeName(dish.name))))
            .map(({ id, name, price, isVeg, isSpecial }) => ({
                id, name, price, isVeg, isSpecial, categoryId, department: section.department,
            })));

        const addedItems = await tx.menuItem.createMany({ data: missing, skipDuplicates: true });
        return { categories: addedCategories.count, items: addedItems.count };
    }, { timeout: 30000 });
}

try {
    const added = await seedMenu();
    console.log(`Added ${added.categories} categories and ${added.items} menu items. Existing records were preserved.`);
} catch (error) {
    console.error('Menu seed rolled back.', error instanceof Error ? error.message : error);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
