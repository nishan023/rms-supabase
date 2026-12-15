import type { OpenAPIV3 } from 'openapi-types';
import { id, operation, query } from './operation.js';
import { choice, flag, list, object, ref, tableType, text, uuid } from './schemas.js';

const categoryName = object({ name: { ...text, example: 'Momo' } });
const categoryResult = object({ message: text, category: ref('Category') });
const itemResult = object({ message: text, menuItem: ref('MenuItem') });
const tableId = [id('id', 'Table UUID from the table list or lookup.')];
const dishId = [id('id', 'Menu item UUID.')];
const exampleLine = { menuItemId: '7fae724e-af27-5b08-855a-419474cb1637', quantity: 2 };
const groupCode: OpenAPIV3.ParameterObject = {
    in: 'header', name: 'X-Seating-Code',
    description: 'Required for dine-in only. Send the private group code as digits, preserving any leading zeros.',
    schema: { ...text, minLength: 4, pattern: '^[0-9]{4,}$', format: 'password' },
};
export const orderResult = object({ message: text, order: ref('PlacedOrder') });
export const orderExamples = {
    'Dine in': { value: { customerType: 'DINE_IN', tableCode: 'T1', items: [exampleLine] } },
    Online: { value: { customerType: 'ONLINE', items: [exampleLine] } },
};

export const restaurantPaths: OpenAPIV3.PathsObject = {
    '/': {
        get: operation('Service', 'health', 'Check that the API is running', { access: 'public' }),
    },
    '/auth/login': {
        post: operation('Authentication', 'login', 'Sign in as a staff member', {
            access: 'public', body: ref('Login'), response: ref('Session'), errors: [400],
            description: 'Copy the returned token into **Authorize**. Invalid input returns 400. The current login controller reports a failed credential check as 500.',
        }),
    },
    '/auth/logout': {
        post: operation('Authentication', 'logout', 'Clear the access cookie', {
            access: 'public',
            description: 'Also clear the bearer token in **Authorize** or in your client. This endpoint does not revoke an issued JWT.',
        }),
    },
    '/menu': {
        get: operation('Menu', 'getMenu', 'Browse dishes by category', {
            access: 'public', response: object({ menu: list(ref('MenuSection')) }),
            description: 'Includes unavailable dishes. Check isAvailable before ordering. Image paths refer to the restaurant web client.',
        }),
    },
    '/menu/admin/category': {
        get: operation('Menu', 'listCategories', 'List categories with item counts', {
            response: object({ categories: list(ref('Category')) }),
        }),
        post: operation('Menu', 'createCategory', 'Create a category', {
            created: true, body: categoryName, response: categoryResult, errors: [400],
        }),
    },
    '/menu/admin/category/{id}': {
        parameters: [id('id', 'Category UUID.')],
        put: operation('Menu', 'updateCategory', 'Rename a category', {
            body: categoryName, response: categoryResult, errors: [400, 404],
        }),
        delete: operation('Menu', 'deleteCategory', 'Delete an empty category', { errors: [400, 404] }),
    },
    '/menu/admin': {
        post: operation('Menu', 'createDish', 'Add a menu item', {
            created: true, body: ref('NewMenuItem'), response: itemResult, errors: [400, 404],
            description: 'Use an existing category ID. Availability and vegetarian status default to true. Special defaults to false.',
        }),
    },
    '/menu/admin/{id}': {
        parameters: dishId,
        put: operation('Menu', 'updateDish', 'Update selected dish fields', {
            body: ref('MenuItemUpdate'), response: itemResult, errors: [400, 404],
        }),
        delete: operation('Menu', 'deleteDish', 'Delete a dish and its recipes', {
            description: 'Dishes linked to previous orders cannot be deleted. Set their availability to false instead.',
            errors: [400, 404],
        }),
    },
    '/menu/admin/{id}/availability': {
        parameters: dishId,
        patch: operation('Menu', 'setAvailability', 'Set dish availability', {
            body: object({ isAvailable: flag }), response: itemResult, errors: [400, 404],
        }),
    },
    '/menu/admin/{id}/special': {
        parameters: dishId,
        patch: operation('Menu', 'setSpecial', 'Set a dish as a daily special', {
            body: object({ isSpecial: flag }), response: itemResult, errors: [400, 404],
        }),
    },
    '/tables/lookup': {
        get: operation('Tables', 'lookupTable', 'Check a table before guest checkout', {
            access: 'public', parameters: [query('table', 'Code printed on the physical table.', 'T1')],
            response: object({ table: ref('Table'), checkout: ref('Checkout') }), errors: [400, 404, 409],
            description: 'Copy checkout.version into X-Seating-Version on the guest order. Check checkout.mode before choosing or entering a group code.',
        }),
    },
    '/tables': {
        get: operation('Tables', 'listTables', 'List tables grouped by type', {
            response: object({ tables: object({ PHYSICAL: list(ref('Table')), WALK_IN: list(ref('Table')), ONLINE: list(ref('Table')) }) }),
        }),
    },
    '/tables/generate-qr': {
        post: operation('Tables', 'generateQr', 'Generate a table QR code', {
            access: 'admin', errors: [400],
            description: 'Supply a table code to reuse or create that table, or a table type to generate the next code. The image is a PNG data URL.',
            body: { ...object({ tableCode: text, tableType }, []), anyOf: [{ required: ['tableCode'] }, { required: ['tableType'] }] },
            examples: { Existing: { value: { tableCode: 'T1' } }, New: { value: { tableType: 'PHYSICAL' } } },
            response: object({ message: text, table: object({ id: uuid, tableCode: text, qrCodeData: text, qrImage: text }) }),
        }),
    },
    '/tables/init': {
        post: operation('Tables', 'initTable', 'Find or create a table by identifier', {
            access: 'admin', body: object({ type: tableType, identifier: text }), response: object({ table: ref('Table') }),
            errors: [400], examples: { 'Walk-in': { value: { type: 'WALK_IN', identifier: 'W1' } } },
        }),
    },
    '/tables/{id}': {
        parameters: tableId,
        delete: operation('Tables', 'deleteTable', 'Delete a table with no order history', { errors: [400] }),
    },
    '/tables/{id}/has-active-order': {
        parameters: tableId,
        get: operation('Tables', 'hasActiveOrder', 'Check for an open bill', {
            response: object({ hasActiveOrder: flag }), errors: [400],
        }),
    },
    '/tables/{id}/seating': {
        parameters: tableId,
        get: operation('Tables', 'getSeating', 'Inspect group code expiry and the open bill', {
            access: 'admin', response: ref('Seating'), errors: [400, 404, 409],
            description: 'The private code is never returned. Use orderId and generation for invalidation.',
        }),
        post: operation('Tables', 'revokeSeating', 'Invalidate the current group code', {
            access: 'admin', body: object({ action: choice('revoke'), orderId: uuid, generation: text }),
            response: ref('Seating'), errors: [400, 404, 409],
            description: 'Use the latest orderId and generation from GET on this path. Only staff can add to the open bill after revocation.',
        }),
    },
    '/orders': {
        post: operation('Guest orders', 'placeGuestOrder', 'Place a guest order or add to a group bill', {
            access: 'public', created: true, errors: [400, 403, 404, 409, 429],
            description: [
                '**Dine-in** requires both headers. Look up the table first. In create mode, choose a unique code of four or more digits. In join mode, use the code chosen by the first guest. In closed mode, ask staff for help.',
                'A code lasts up to two hours from the first order. Payment, cancellation or admin invalidation ends access. Later orders need the current version from a fresh lookup or order.checkout.version.',
                '**Online** orders omit both headers and tableCode. Staff place walk-in orders via POST /admin/orders.',
            ].join('\n\n'),
            parameters: [groupCode, {
                name: 'X-Seating-Version', in: 'header', schema: text,
                description: 'Required for dine-in only. Copy checkout.version from GET /tables/lookup.',
            }],
            body: { oneOf: [ref('DineInOrder'), ref('OnlineOrder')] }, examples: orderExamples, response: orderResult,
        }),
    },
    '/orders/{id}': {
        parameters: [id('id', 'Order UUID.')],
        get: operation('Guest orders', 'getGuestOrder', 'Read an order receipt', {
            access: 'public', parameters: [groupCode], response: object({ order: ref('Order') }),
            description: 'A physical table receipt requires the active group code for this specific bill.',
            errors: [403, 404, 429],
        }),
    },
};
