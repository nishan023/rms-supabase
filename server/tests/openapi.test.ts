import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import SwaggerParser from '@apidevtools/swagger-parser';
import type { Router } from 'express';
import { openapi } from '../src/docs/index.js';

// Documentation tests must not sign in, access a real database or place orders.
process.env.DATABASE_URL = 'postgresql://127.0.0.1:1/docs_test';
process.env.JWT_SECRET = randomUUID();
const { default: app, apiRouters } = await import('../src/app.js');
const { protect, isAdmin } = await import('../src/middleware/auth.middleware.js');

test('the OpenAPI document validates with all references resolved locally', async () => {
    await SwaggerParser.validate(structuredClone(openapi), { resolve: { external: false } });
});

test('the documented methods, paths and access rules match Express', () => {
    const actual = new Map<string, string>();
    const documented = new Map<string, string>();
    const operationIds = new Set<string>();
    const routers: Record<string, Router> = { '': app.router, ...apiRouters };
    for (const [prefix, router] of Object.entries(routers)) {
        for (const { route } of router.stack) {
            if (!route || route.path === '/openapi.json') continue;
            const path = (prefix + route.path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}') || '/';
            const checks = route.stack.map(layer => layer.handle);
            const access = checks.includes(isAdmin) ? 'admin' : checks.includes(protect) ? 'staff' : 'public';
            for (const { method } of route.stack) actual.set(method + ' ' + path, access);
        }
    }
    for (const [path, item] of Object.entries(openapi.paths)) {
        for (const method of ['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace'] as const) {
            const operation = item?.[method];
            if (!operation) continue;
            const key = method + ' ' + path;
            assert.ok(operation.operationId && !operationIds.has(operation.operationId), key);
            operationIds.add(operation.operationId);
            const security = operation.security ?? openapi.security;
            const access = security?.length ? operation.description?.startsWith('**Admin only.**') ? 'admin' : 'staff' : 'public';
            if (access !== 'public') {
                assert.deepEqual(security, [{ staffToken: [] }], key);
                assert.ok(operation.responses['401'], key);
            }
            if (access === 'admin') assert.ok(operation.responses['403'], key);
            documented.set(key, access);
        }
    }
    assert.deepEqual(documented, actual);
});

test('Express serves Swagger UI, its local assets and the machine-readable spec', async t => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => { server.close(); });
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const base = 'http://127.0.0.1:' + address.port;
    const ui = await fetch(base + '/api-docs');
    assert.equal(ui.status, 200);
    assert.match(await ui.text(), /id="swagger-ui"/);
    for (const file of ['swagger-ui-init.js', 'swagger-ui-bundle.js', 'swagger-ui-standalone-preset.js', 'swagger-ui.css']) {
        const asset = await fetch(new URL(file, ui.url));
        assert.equal(asset.status, 200, file);
        assert.match(asset.headers.get('content-type') ?? '', file.endsWith('.js') ? /javascript/ : /text\/css/);
        if (file === 'swagger-ui-init.js') assert.match(await asset.text(), /\/openapi\.json/);
        else await asset.body?.cancel();
    }
    const spec = await fetch(base + '/openapi.json');
    assert.equal(spec.status, 200);
    assert.deepEqual(await spec.json(), openapi);
    assert.equal((await fetch(base + '/admin/orders/active')).status, 401);
});
