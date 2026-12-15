import type { OpenAPIV3 } from 'openapi-types';
import { id, operation, query } from './operation.js';
import { orderExamples, orderResult } from './restaurant.js';
import { choice, integer, list, number, object, ref, text, uuid, type Schema } from './schemas.js';

const billId = [id('orderId', 'Order UUID.')];
const billLine = [...billId, id('menuItemId', 'Dish UUID, not the order line UUID.')];
const updatedOrder = object({ message: text, order: ref('Order') });
const updatedTotal = object({ message: text, newTotal: number });
const payment = { orderId: uuid, discount: ref('Discount') };
const paymentReceipt = { message: text, bill: ref('PaymentBill') };
const amount = { ...number, minimum: 0 };
const exampleOrderId = '00000000-0000-4000-8000-000000000001';
const accountId = [id('accountId', 'Customer credit account UUID.')];
const contact = { fullName: text, phoneNumber: text };
const success = choice('success');
const customerData = (data: Schema) => object({ status: success, data });
const customers = (name: string) => object({ status: success, results: integer, data: list(ref(name)) });
const ledgerResult = object({
    status: success, message: text, data: object({ transaction: ref('CreditEntry'), updatedCustomer: ref('Customer') }),
});
const reportDates: OpenAPIV3.ParameterObject[] = ['start_date', 'end_date'].map(name => ({
    name, in: 'query', schema: { type: 'string', format: 'date' },
    description: 'Inclusive calendar date in YYYY-MM-DD format. Supply both dates for a precise reporting period.',
}));

export const adminPaths: OpenAPIV3.PathsObject = {
    '/admin/orders': {
        post: operation('Staff orders', 'placeStaffOrder', 'Open or add to an order as staff', {
            access: 'admin', created: true, response: orderResult, errors: [400, 404, 409],
            description: 'Staff can order for physical tables without guest headers. A bill opened by staff stays staff-only. Omit tableCode for walk-in and online orders.',
            body: { oneOf: [ref('DineInOrder'), ref('WalkInOrder'), ref('OnlineOrder')] },
            examples: { 'Walk-in': { value: { ...orderExamples.Online.value, customerType: 'WALK_IN', customerName: 'Walk-in' } }, ...orderExamples },
        }),
    },
    '/admin/orders/active': {
        get: operation('Staff orders', 'listActiveOrders', 'List pending, preparing and served orders', {
            response: object({ orders: list(ref('Order')) }),
        }),
    },
    '/admin/orders/history': {
        get: operation('Staff orders', 'listOrderHistory', 'List paid orders, credit transactions and settlements', {
            response: object({
                orders: list(ref('Order')), creditTransactions: list(ref('CreditEntry')), debtSettlements: list(ref('Settlement')),
            }),
        }),
    },
    '/admin/orders/{orderId}/bill': {
        parameters: billId,
        get: operation('Staff orders', 'getBill', 'Read a bill with table and line items', {
            response: object({ order: ref('Order') }), errors: [404],
        }),
    },
    '/admin/orders/{orderId}/preparing': {
        parameters: billId,
        patch: operation('Staff orders', 'prepareOrder', 'Mark an open order as preparing', {
            response: updatedOrder, errors: [409],
        }),
    },
    '/admin/orders/{orderId}/serve': {
        parameters: billId,
        patch: operation('Staff orders', 'serveOrder', 'Mark an open order as served', {
            response: updatedOrder, errors: [409],
        }),
    },
    '/admin/orders/{orderId}/items': {
        parameters: billId,
        post: operation('Staff orders', 'addOrderItems', 'Add dishes to an existing order', {
            body: object({ items: list(ref('LineInput')) }), response: updatedTotal, errors: [400, 404],
        }),
    },
    '/admin/orders/{orderId}/items/{menuItemId}/reduce': {
        parameters: billLine,
        patch: operation('Staff orders', 'reduceOrderItem', 'Reduce a dish quantity', {
            body: object({ quantity: { ...integer, minimum: 1, default: 1 } }, []), response: updatedTotal,
            description: 'The line is removed when its remaining quantity reaches zero.', errors: [404],
        }),
    },
    '/admin/orders/{orderId}/items/{menuItemId}': {
        parameters: billLine,
        delete: operation('Staff orders', 'removeOrderItem', 'Remove an entire order line', {
            response: updatedTotal, errors: [404],
        }),
    },
    '/orders/{id}/items/{itemId}': {
        parameters: [id('id', 'Order UUID.'), id('itemId', 'Menu item UUID.')],
        patch: operation('Staff orders', 'adjustOrderQuantity', 'Change a pending or preparing line by one', {
            access: 'admin', body: object({ action: choice('increment', 'decrement') }),
            response: updatedOrder, errors: [400, 404],
        }),
    },
    '/orders/{id}/cancel': {
        parameters: [id('id', 'Order UUID.')],
        patch: operation('Staff orders', 'cancelOrder', 'Cancel an order and restore stock', {
            access: 'admin', description: 'Closes guest access for this bill.', response: updatedOrder, errors: [404, 409],
        }),
    },
    '/payments/cash': {
        post: operation('Payments', 'payCash', 'Record a cash payment and calculate change', {
            body: object({ ...payment, cashAmount: amount }, ['orderId', 'cashAmount']),
            examples: { 'Rs. 380 subtotal with Rs. 20 off': { value: {
                orderId: exampleOrderId, discount: { type: 'FIXED', value: 20 }, cashAmount: 360,
            } } },
            description: 'cashAmount is the amount tendered. It must cover the discounted total.',
            response: object({ ...paymentReceipt, change: number }), errors: [400, 404, 409],
        }),
    },
    '/payments/online': {
        post: operation('Payments', 'payOnline', 'Record an online payment', {
            body: object(payment, ['orderId']), response: object(paymentReceipt), errors: [400, 404, 409],
            description: 'The server calculates the amount from the order and optional discount.',
        }),
    },
    '/payments/mixed': {
        post: operation('Payments', 'payMixed', 'Split a bill between cash and online payment', {
            body: object({ ...payment, cashAmount: amount, onlineAmount: amount }, ['orderId', 'cashAmount', 'onlineAmount']),
            examples: { 'Rs. 380 subtotal with 10% off': { value: {
                orderId: exampleOrderId, discount: { type: 'PERCENT', value: 10 }, cashAmount: 100, onlineAmount: 242,
            } } },
            description: 'Cash and online amounts must add up to the discounted payable total.',
            response: object(paymentReceipt), errors: [400, 404, 409],
        }),
    },
    '/payments/credit': {
        post: operation('Payments', 'payCredit', 'Charge the bill to an existing credit account', {
            body: object({ ...payment, customerPhone: text }, ['orderId', 'customerPhone']),
            response: object(paymentReceipt), errors: [400, 404, 409],
        }),
    },
    '/admin/credit-accounts': {
        get: operation('Credit accounts', 'listCreditAccounts', 'List accounts with ledger counts and latest activity', {
            response: customers('CustomerSummary'),
        }),
        post: operation('Credit accounts', 'createCreditAccount', 'Open a credit account', {
            created: true, body: object(contact), response: customerData(ref('Customer')), errors: [400],
        }),
    },
    '/admin/credit-accounts/search': {
        get: operation('Credit accounts', 'searchCreditAccounts', 'Search customers by name or phone', {
            parameters: [query('query', 'Part of a name or phone number.', 'Rai')],
            response: customers('Customer'), errors: [400],
        }),
    },
    '/admin/credit-accounts/{accountId}': {
        parameters: accountId,
        get: operation('Credit accounts', 'getCreditAccount', 'Read the customer and credit ledger', {
            response: customerData(ref('CustomerDetails')), errors: [400, 404],
        }),
        patch: operation('Credit accounts', 'updateCreditAccount', 'Update a customer name or phone', {
            body: object(contact, []), response: customerData(ref('Customer')), errors: [400],
        }),
        delete: operation('Credit accounts', 'deleteCreditAccount', 'Delete a zero-balance account', {
            description: 'Deletes its ledger and settlements. Associated orders remain in order history.',
            response: object({ status: success, message: text }), errors: [400, 404],
        }),
    },
    '/admin/credit-accounts/{accountId}/payment': {
        parameters: accountId,
        post: operation('Credit accounts', 'recordRepayment', 'Record a repayment against the oldest debts first', {
            body: ref('LedgerInput'), response: ledgerResult, errors: [400, 404],
        }),
    },
    '/admin/credit-accounts/{accountId}/charge': {
        parameters: accountId,
        post: operation('Credit accounts', 'recordCharge', 'Add a manual charge to a credit account', {
            body: ref('LedgerInput'), response: ledgerResult, errors: [400, 404],
        }),
    },
    '/admin/inventory': {
        get: operation('Inventory', 'listStock', 'List stock levels and minimum quantities', { response: list(ref('StockItem')) }),
    },
    '/admin/inventory/purchase': {
        post: operation('Inventory', 'recordPurchase', 'Record a purchase and increase stock', {
            created: true, body: ref('Purchase'), response: object({ message: text, purchaseId: uuid, currentStock: integer }),
            description: 'Provide totalCost for profit reporting. The service defaults it to zero if omitted.',
            examples: { Rice: { value: { itemName: 'Rice', quantity: 10, unit: 'kg', costPerUnit: 110, totalCost: 1100 } } },
        }),
    },
    '/admin/inventory/{itemId}/transactions': {
        parameters: [id('itemId', 'Inventory item UUID.')],
        get: operation('Inventory', 'listStockMovements', 'List stock movements, newest first', { response: list(ref('StockMovement')) }),
    },
    '/admin/reports/sales': {
        get: operation('Reports', 'salesReport', 'Summarize sales by payment method and department', {
            parameters: reportDates, response: ref('SalesReport'), errors: [400],
        }),
    },
    '/admin/reports/profit': {
        get: operation('Reports', 'profitReport', 'Compare net revenue with recorded purchases', {
            parameters: reportDates, response: ref('ProfitReport'), errors: [400],
        }),
    },
    '/admin/reports/credit': {
        get: operation('Reports', 'creditReport', 'List positive balances and total outstanding credit', {
            response: ref('CreditReport'),
        }),
    },
};
