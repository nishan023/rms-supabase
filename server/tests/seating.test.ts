import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

// These are integration tests, including orders and payments. Never use the app's .env.
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !['127.0.0.1', 'localhost'].includes(new URL(testUrl).hostname)
    || !new URL(testUrl).pathname.endsWith('_test')) {
    throw new Error('Set TEST_DATABASE_URL to a disposable local database ending in _test.');
}
process.env.DATABASE_URL = testUrl;
process.env.JWT_SECRET = randomUUID();

test('table access is per seating, including concurrent orders and turnover', async t => {
    const { default: app } = await import('../src/app.js');
    const { default: db } = await import('../src/config/prisma.js');
    const { createAccessToken } = await import('../src/helpers/token.js');
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => { server.close(); await db.$disconnect(); });
    const address = server.address();
    assert.ok(address && typeof address !== 'string');

    const profile = await db.profile.create({
        data: { id: randomUUID(), email: randomUUID() + '@example.test', password: randomUUID() },
    });
    const staff = { Authorization: 'Bearer ' + createAccessToken(profile.id, profile.email, profile.role) };
    const category = await db.menuCategory.create({ data: { name: randomUUID() } });
    const dish = await db.menuItem.create({
        data: { categoryId: category.id, name: 'Test dish', price: 150 },
    });
    const stock = await db.inventoryItem.create({ data: { name: randomUUID(), currentStock: 100 } });
    await db.itemRecipe.create({ data: { menuItemId: dish.id, inventoryItemId: stock.id } });
    const tableCode = 'T' + randomUUID().toUpperCase();
    const table = await db.table.create({ data: { tableCode, tableType: 'PHYSICAL', qrToken: randomUUID() } });
    const path = '/tables/' + table.id + '/seating';
    const items = [{ menuItemId: dish.id, quantity: 1 }];
    const dine = { customerType: 'DINE_IN', tableCode, items };
    const request = async (url: string, status: number | number[], body?: unknown, headers: Record<string, string> = {},
        method = body ? 'POST' : 'GET') => {
        const response = await fetch('http://127.0.0.1:' + address.port + url, {
            method, headers: { 'Content-Type': 'application/json', ...headers },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const result = await response.json();
        assert.ok([status].flat().includes(response.status), method + ' ' + url + ' ' + response.status + ' ' + result.message);
        return result;
    };

    const lookup = async (code = tableCode) => {
        const result = await request('/tables/lookup?table=' + code, 200);
        assert.equal('qrToken' in result.table, false);
        assert.equal('orders' in result.table, false);
        assert.equal('code' in result.checkout, false);
        return result.checkout;
    };
    const headers = (code: string, state: { version: string }) =>
        ({ 'X-Seating-Code': code, 'X-Seating-Version': state.version });
    const current = () => request(path, 200, undefined, staff);
    const cancel = (id: string) => request('/orders/' + id + '/cancel', 200, {}, staff, 'PATCH');
    const otherTable = () => db.table.create({
        data: { tableCode: 'C' + randomUUID().toUpperCase(), tableType: 'PHYSICAL', qrToken: randomUUID() },
    });

    await request(path, 401);
    await request(path, 401, { action: 'revoke' });
    await request('/tables/generate-qr', 401, { tableCode });
    await request('/tables/init', 401, { type: 'PHYSICAL', identifier: tableCode });
    await request('/admin/orders', 401, dine);
    await request('/orders', 403, dine);
    const empty = await lookup();
    assert.equal(empty.mode, 'create');
    for (const code of ['123', 'bad1', '12-34', 'OLDABC34']) {
        await request('/orders', 403, dine, headers(code, empty));
    }
    await request('/orders', 409, { ...dine, items: [{ menuItemId: randomUUID(), quantity: 1 }] }, headers('0042', empty));
    assert.deepEqual(await lookup(), empty);
    assert.equal(await db.order.count({ where: { tableId: table.id } }), 0);

    // Simultaneous first checkouts must never merge two groups.
    const start = Date.now();
    const attempts = ['0042', '0123456789'];
    const race = await Promise.all(attempts.map(code => request('/orders', [201, 403], dine, headers(code, empty))));
    assert.equal(race.filter(entry => entry.order).length, 1);
    const winner = race.findIndex(entry => entry.order);
    const id = race[winner].order.orderId;
    const code = attempts[winner]!;
    const active = await lookup();
    assert.equal(active.mode, 'join');
    assert.deepEqual(race[winner].order.checkout, active);
    const expiry = Date.parse(active.expiresAt);
    assert.ok(expiry >= start + 7200000 && expiry <= Date.now() + 7200000);
    assert.equal((await current()).seating.code, undefined);
    assert.equal((await current()).seating.expiresAt, active.expiresAt);
    assert.equal(await db.order.count({ where: { tableId: table.id } }), 1);
    const a = headers(code, active);
    const wrong = headers('9988', active);
    await request('/orders', 403, { ...dine, source: 'staff', isAdmin: true });
    await request('/orders', 403, dine, wrong);
    await request('/orders', 400, { ...dine, customerType: 'ONLINE' });
    await request('/orders', 403, { ...dine, customerType: 'WALK_IN' });
    await request('/orders/' + id, 403);
    await request('/orders/' + id, 403, undefined, wrong);
    await request('/orders/' + id + '/cancel', 401, {}, a, 'PATCH');
    await request('/orders/' + id + '/items/' + dish.id, 401, { action: 'increment' }, a, 'PATCH');
    assert.equal((await request('/orders', 201, dine, a)).order.orderId, id);
    const saved = await request('/orders/' + id, 200, undefined, a);
    assert.equal(Number(saved.order.totalAmount), 300);
    assert.equal(saved.order.items[0].quantity, 2);
    assert.equal((await db.inventoryItem.findUniqueOrThrow({ where: { id: stock.id } })).currentStock, 98);
    assert.deepEqual(await lookup(), active);
    const other = await otherTable();
    const otherDine = { ...dine, tableCode: other.tableCode };
    const otherStart = headers(code, await lookup(other.tableCode));
    await request('/orders', 403, otherDine, a);
    await request('/orders', 409, otherDine, otherStart);
    assert.equal(await db.order.count({ where: { tableId: other.id } }), 0);

    // Test the same server-side discount and total that the cashier sees.
    const oldState = await current();
    await request('/payments/cash', 400, { orderId: id, cashAmount: 300, discount: { type: 'PERCENT', value: 105 } }, staff);
    const cash = await request('/payments/cash', 200, { orderId: id, cashAmount: 280, discount: { type: 'FIXED', value: 20 } }, staff);
    assert.equal(cash.bill.finalPayable, 280);
    assert.equal(cash.bill.discountAmount, 20);
    assert.equal(cash.change, 0);
    await request('/orders', 403, dine, a);
    await request('/orders', 403, dine, headers(code, empty));
    await request('/admin/orders/' + id + '/serve', 409, {}, staff, 'PATCH');
    await request(path, 409, { action: 'revoke', orderId: id, generation: oldState.generation }, staff);
    assert.equal((await lookup()).mode, 'create');

    // Closed seats release their code. Two different tables cannot reserve it together.
    const third = await otherTable();
    const thirdDine = { ...dine, tableCode: third.tableCode };
    const thirdStart = headers(code, await lookup(third.tableCode));
    const claims = await Promise.all([
        request('/orders', [201, 409], otherDine, otherStart),
        request('/orders', [201, 409], thirdDine, thirdStart),
    ]);
    assert.equal(claims.filter(entry => entry.order).length, 1);
    await cancel(claims.find(entry => entry.order).order.orderId);

    const nextCode = code === '0042' ? '0123456789' : '0042';
    const next = await request('/orders', 201, dine, headers(nextCode, await lookup()));
    const b = headers(nextCode, await lookup());
    assert.notEqual(next.order.orderId, id);
    await request('/orders/' + id, 403, undefined, b);
    await request('/orders', 403, dine, a);
    const admin = await current();
    const revoke = { action: 'revoke', orderId: admin.orderId, generation: admin.generation };
    await request(path, 400, { ...revoke, action: 'issue' }, staff);
    await request(path, 401, revoke);
    assert.equal((await request(path, 200, revoke, staff)).seating, null);
    assert.equal((await lookup()).mode, 'closed');
    await request('/orders', 403, dine, b);
    await request('/orders', 403, dine, headers('8855', await lookup()));
    await request('/orders/' + admin.orderId, 403, undefined, b);
    assert.equal((await request('/admin/orders', 201, dine, staff)).order.orderId, admin.orderId);
    await cancel(admin.orderId);
    await request('/orders', 403, dine, b);

    const fresh = await request('/orders', 201, dine, headers('0088', await lookup()));
    const group = await lookup();
    const bad = headers('0022', group);
    await request('/orders/' + fresh.order.orderId, 403, undefined, bad);
    for (let i = 0; i < 3; i++) await request('/orders', 403, dine, bad);
    await request('/orders', 429, dine, bad);
    await request('/orders/' + fresh.order.orderId, 429, undefined, bad);
    const row = await db.table.findUniqueOrThrow({ where: { id: table.id } });
    await db.table.update({
        where: { id: table.id }, data: { qrToken: row.qrToken.replace(String(Date.parse(group.expiresAt)), '1000000000000') },
    });
    assert.equal((await current()).seating, null);
    assert.equal((await lookup()).mode, 'closed');
    await request('/orders', 403, dine, headers('0088', group));
    await request('/orders', 403, dine, headers('8855', await lookup()));
    await request('/orders/' + fresh.order.orderId, 403, undefined, headers('0088', group));
    const reuse = await request('/orders', 201, otherDine, headers('0088', await lookup(other.tableCode)));
    await cancel(reuse.order.orderId);
    await cancel(fresh.order.orderId);

    const name = randomUUID();
    const manual = await request('/admin/orders', 201, { ...dine, customerName: name }, staff);
    const walkIn = await request('/admin/orders', 201, { customerType: 'WALK_IN', items, customerName: name }, staff);
    const online = await request('/orders', 201, { customerType: 'ONLINE', items });
    assert.notEqual(manual.order.tableId, walkIn.order.tableId);
    assert.notEqual(manual.order.tableId, online.order.tableId);
    assert.equal((await lookup()).mode, 'closed');
    await request('/orders', 403, dine, headers('7711', await lookup()));
    const mixed = await request('/payments/mixed', 200, {
        orderId: manual.order.orderId, discount: { type: 'PERCENT', value: 12.5 }, cashAmount: 100, onlineAmount: 31.25,
    }, staff);
    assert.equal(mixed.bill.finalPayable, 131.25);
    assert.equal(mixed.bill.discountAmount, 18.75);
    assert.equal((await lookup()).mode, 'create');
});
