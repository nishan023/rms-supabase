import type { Department } from '@prisma/client';
import { v5 as uuid } from 'uuid';

// Keep these keys stable. They identify seeded records independently of display names.
const namespace = '66ceda67-7393-45ba-b992-90cc908628e7';

function dish(key: string, name: string, price: number, isVeg: boolean,
    portion: string, description: string, isSpecial = false) {
    return {
        id: uuid('dish/' + key, namespace),
        name, price, isVeg, isSpecial, portion, description,
        image: `/menu/${key}.webp`,
    };
}

function section(key: string, name: string, department: Department, items: ReturnType<typeof dish>[]) {
    return { id: uuid('category/' + key, namespace), name, department, items };
}

// Prices are in NPR. The first dish is the preferred cover for each category.
export const catalog = [
    section('khana', 'Khana Sets', 'KITCHEN', [
        dish('chicken-khana', 'Chicken Khana Set', 420, false, '1 thali',
            'Chicken curry, dal, rice, tarkari, saag, achar and papad.', true),
        dish('veg-khana', 'Veg Khana Set', 290, true, '1 thali',
            'Rice and dal with seasonal vegetables, saag, achar and papad.'),
        dish('dhido', 'Kodo Dhido & Mutton', 550, false, '1 thali',
            'Finger millet dhido with goat curry, black dal, greens and gundruk achar.'),
    ]),
    section('momo', 'Momo', 'KITCHEN', [
        dish('buff-momo', 'Buff Steam Momo', 180, false, '10 pcs',
            'Steamed buffalo dumplings with roasted tomato and sesame achar.'),
        dish('jhol-momo', 'Chicken Jhol Momo', 250, false, '10 pcs',
            'Chicken dumplings in a tangy tomato and sesame broth.', true),
        dish('veg-kothey', 'Veg Kothey Momo', 190, true, '10 pcs',
            'Pan-seared vegetable dumplings with crisp bases and red achar.'),
    ]),
    section('newari', 'Newari Khaja', 'KITCHEN', [
        dish('samay-baji', 'Samay Baji', 380, false, '1 set',
            'Chiura with buff choila, bara, egg, soybeans, dried fish and achar.', true),
        dish('bara', 'Plain Bara', 140, true, '2 pcs',
            'Pan-fried black lentil patties with fresh tomato achar.'),
        dish('chatamari', 'Keema Egg Chatamari', 260, false, '1 pc',
            'Thin rice crepe topped with minced buffalo, onion, tomato and egg.'),
    ]),
    section('grill', 'Sekuwa & Choila', 'KITCHEN', [
        dish('mutton-sekuwa', 'Mutton Sekuwa', 450, false, '1 plate',
            'Charcoal-grilled spiced goat with red onion and lime.', true),
        dish('buff-choila', 'Buff Choila', 290, false, '1 plate',
            'Smoky grilled buffalo tossed with mustard oil, chilli and green garlic.'),
        dish('chicken-sadheko', 'Chicken Sadheko', 310, false, '1 plate',
            'Shredded grilled chicken with red onion, green chilli, coriander and lemon.'),
    ]),
    section('curry', 'Curry & Tarkari', 'KITCHEN', [
        dish('mutton-curry', 'Khasiko Masu', 420, false, '1 bowl',
            'Bone-in goat simmered with onion, tomato and ground spices.'),
        dish('aloo-tama', 'Aloo Tama Bodi', 190, true, '1 bowl',
            'Potato, fermented bamboo shoots and black-eyed peas in a sour broth.'),
        dish('paneer-peas', 'Matar Paneer', 280, true, '1 bowl',
            'Paneer and green peas in a spiced tomato gravy.'),
    ]),
    section('noodles', 'Chow Mein & Thukpa', 'KITCHEN', [
        dish('chicken-chowmein', 'Chicken Chow Mein', 220, false, '1 plate',
            'Wok-fried noodles with chicken, cabbage, peppers and spring onion.'),
        dish('veg-chowmein', 'Veg Chow Mein', 160, true, '1 plate',
            'Stir-fried noodles with shredded cabbage, carrot and capsicum.'),
        dish('thukpa', 'Chicken Thukpa', 250, false, '1 bowl',
            'Noodle soup with shredded chicken, greens, carrot and chilli oil.'),
    ]),
    section('breakfast', 'Breakfast', 'KITCHEN', [
        dish('sel-roti', 'Sel Roti & Aloo Achar', 150, true, '2 rings',
            'Crisp rice flour rings with spiced potato pickle.'),
        dish('puri-tarkari', 'Puri Tarkari', 160, true, '3 puris',
            'Puffed wheat puris with potato and chickpea curry.'),
        dish('chana-anda', 'Chana Anda', 140, false, '1 plate',
            'Spiced black chickpeas with boiled egg, onion and coriander.'),
    ]),
    section('snacks', 'Street Snacks', 'KITCHEN', [
        dish('pani-puri', 'Pani Puri', 100, true, '6 pcs',
            'Crisp shells with potato, chickpeas and mint tamarind water.'),
        dish('chatpate', 'Chatpate', 120, true, '1 bowl',
            'Puffed rice, crunchy noodles, peanuts, onion and fresh lemon.'),
        dish('aloo-sadheko', 'Aloo Sadheko', 150, true, '1 plate',
            'Potatoes tossed in toasted sesame, mustard oil, chilli and lemon.'),
    ]),
    section('sides', 'Rice & Sides', 'KITCHEN', [
        dish('jeera-rice', 'Jeera Rice', 140, true, '1 bowl',
            'Long-grain rice with toasted cumin and coriander.'),
        dish('saag', 'Rayo Ko Saag', 100, true, '1 bowl',
            'Mustard greens sautéed with garlic and dried chilli.'),
        dish('gundruk', 'Gundruk Ko Achar', 90, true, '1 portion',
            'Fermented greens with fresh tomato, onion and mustard oil.'),
    ]),
    section('sweets', 'Sweets & Desserts', 'KITCHEN', [
        dish('yomari', 'Chaku Yomari', 180, true, '2 pcs',
            'Steamed rice flour dumplings filled with molasses and sesame.', true),
        dish('juju-dhau', 'Juju Dhau', 140, true, '1 pot',
            'Bhaktapur-style sweet buffalo milk yogurt set in a clay pot.'),
        dish('kheer', 'Kheer', 130, true, '1 bowl',
            'Slow-cooked milk and rice pudding with nuts and raisins.'),
    ]),
    section('tea', 'Chiya', 'DRINK', [
        dish('chiya', 'Masala Chiya', 70, true, '1 cup',
            'Milk tea brewed with ginger and crushed cardamom.'),
        dish('lemon-tea', 'Lemon Ginger Tea', 80, true, '1 cup',
            'Black tea with fresh lemon and sliced ginger.'),
        dish('black-tea', 'Kalo Chiya', 45, true, '1 cup',
            'Nepali black tea served without milk.'),
    ]),
    section('cold', 'Cold Drinks', 'DRINK', [
        dish('lassi', 'Sweet Lassi', 160, true, '1 glass',
            'Chilled blended yogurt topped with cashews and raisins.'),
        dish('lemon-soda', 'Kagati Soda', 120, true, '1 glass',
            'Sparkling water, fresh lime, mint and ice.'),
        dish('mohi', 'Masala Mohi', 90, true, '1 glass',
            'Lightly salted buttermilk with roasted cumin.'),
    ]),
];

export const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

const dishes = catalog.flatMap(category => category.items);
const byId = new Map(dishes.map(item => [item.id, item]));
const byName = new Map(dishes.map(item => [normalizeName(item.name), item]));

// Static catalog metadata only. Availability, specials and pricing always come from the DB.
export function withMenuDetails<T extends { id: string; name: string }>(item: T) {
    const match = byId.get(item.id) ?? byName.get(normalizeName(item.name));
    if (!match) return item;
    const { image, portion, description } = match;
    return { ...item, image, portion, description };
}
