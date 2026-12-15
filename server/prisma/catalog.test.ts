import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { catalog, normalizeName, withMenuDetails } from '../src/menu/catalog.js';

test('every menu section has a cover, distinct dishes and both photo sizes', () => {
    const ids = new Set<string>();
    const names = new Set<string>();
    const photos = new Set<string>();
    for (const section of catalog) {
        assert.ok(section.items.length > 0, section.name);
        for (const entry of [section, ...section.items]) {
            assert.ok(!ids.has(entry.id), entry.id);
            assert.ok(!names.has(normalizeName(entry.name)), entry.name);
            ids.add(entry.id);
            names.add(normalizeName(entry.name));
        }
        for (const item of section.items) {
            assert.ok(item.price > 0 && item.portion && item.description, item.name);
            assert.ok(!photos.has(item.image), item.image);
            photos.add(item.image);
            for (const path of [item.image, item.image.replace('/menu/', '/menu/thumb/')]) {
                assert.ok(existsSync(new URL('../../client/public' + path, import.meta.url)), path);
            }
        }
    }
});

test('display metadata preserves staff edits and unknown dishes', () => {
    const dish = catalog[0]!.items[0]!;
    const edited = { id: dish.id, name: 'Renamed dish', price: 99, isAvailable: false };
    const result = withMenuDetails(edited);
    assert.ok('image' in result && result.image === dish.image);
    assert.equal(result.name, edited.name);
    assert.equal(result.price, 99);
    assert.equal(result.isAvailable, false);
    const other = { id: 'custom', name: 'Custom dish' };
    assert.deepEqual(withMenuDetails(other), other);
});
