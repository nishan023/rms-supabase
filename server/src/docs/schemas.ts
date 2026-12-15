import type { OpenAPIV3 } from 'openapi-types';
import { Department, OrderStatus, PaymentMethod, TableType, TransactionType } from '@prisma/client';

export type Schema = OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject;

export const ref = (name: string): OpenAPIV3.ReferenceObject => ({ $ref: '#/components/schemas/' + name });
export const list = (items: Schema): OpenAPIV3.ArraySchemaObject => ({ type: 'array', items });
export const choice = (...values: string[]): OpenAPIV3.SchemaObject => ({ type: 'string', enum: values });
export const object = (properties: Record<string, Schema>, required = Object.keys(properties)): OpenAPIV3.SchemaObject =>
    ({ type: 'object', properties, ...(required.length && { required }) });

export const text = { type: 'string' } as const;
export const uuid = { type: 'string', format: 'uuid' } as const;
export const flag = { type: 'boolean' } as const;
export const number = { type: 'number' } as const;
export const integer = { type: 'integer' } as const;
export const timestamp = { type: 'string', format: 'date-time' } as const;
export const decimal = { ...text, description: 'Decimal serialized as a string by Prisma.', example: '190' };
export const tableType = choice(...Object.values(TableType));
const department = choice(...Object.values(Department));
const paymentMethod = choice(...Object.values(PaymentMethod));
const nullableText = { ...text, nullable: true };
const nullableId = { ...uuid, nullable: true };
const checkoutVersion = { ...text, description: 'Opaque checkout version returned by the current table lookup.' };
const dishFields = {
    name: { ...text, example: 'Veg Kothey Momo' }, department,
    isAvailable: flag, isSpecial: flag, isVeg: { ...flag, nullable: true },
};
export const dishInput = { ...dishFields, categoryId: uuid, price: { ...number, example: 190 } };
const dishOutput = {
    ...dishFields, id: uuid, price: decimal,
    image: { ...text, example: '/menu/veg-kothey.webp' },
    portion: { ...text, example: '10 pcs' }, description: text,
};
const orderFields = {
    id: uuid, tableId: uuid, status: choice(...Object.values(OrderStatus)), totalAmount: decimal,
    customerId: nullableId, customerPhone: nullableText, customerName: nullableText,
    discountAmount: decimal, discountValue: { ...decimal, nullable: true },
    discountType: { ...choice('PERCENT', 'FIXED'), nullable: true },
    cashAmount: decimal, onlineAmount: decimal, creditAmount: decimal, settledAmount: decimal, dueAmount: decimal,
    paymentMethod: { ...paymentMethod, nullable: true }, createdAt: timestamp, updatedAt: timestamp,
    items: list(ref('OrderLine')), table: ref('Table'),
};
const contact = { customerName: { ...text, maxLength: 150 }, mobileNumber: { ...text, maxLength: 32 } };
const orderRequest = (type: 'DINE_IN' | 'ONLINE' | 'WALK_IN') => object({
    customerType: choice(type), ...contact,
    ...(type === 'DINE_IN' && { tableCode: { ...text, minLength: 1, maxLength: 100, example: 'T1' } }),
    items: { ...list(ref('LineInput')), minItems: 1, maxItems: 200 },
}, type === 'DINE_IN' ? ['customerType', 'items', 'tableCode'] : ['customerType', 'items']);
const customer = { id: uuid, fullName: text, phoneNumber: text, totalDue: decimal, createdAt: timestamp };
const period = object({ startDate: timestamp, endDate: timestamp });

export const schemas = {
    Error: object({ status: choice('fail', 'error'), message: text }),
    Message: object({ message: text }),
    Login: object({
        email: { ...text, format: 'email', example: 'manager@example.test' },
        password: { ...text, format: 'password', minLength: 1, writeOnly: true },
    }),
    Session: object({
        message: text, token: { ...text, description: 'Staff JWT for Authorize.' },
        user: object({ id: uuid, email: { ...text, format: 'email' }, role: choice('admin') }),
    }),
    Category: object({ id: uuid, name: text, createdAt: timestamp, _count: object({ items: integer }) }, ['id', 'name']),
    MenuSection: object({
        categoryId: uuid, categoryName: { ...text, example: 'Momo' }, image: text, items: list(ref('Dish')),
    }, ['categoryId', 'categoryName', 'items']),
    Dish: object(dishOutput, ['id', 'name', 'price', 'department', 'isAvailable', 'isSpecial', 'isVeg']),
    MenuItem: object({
        ...dishOutput, categoryId: uuid, category: ref('Category'), createdAt: timestamp, updatedAt: timestamp,
    }, ['id', 'name', 'price', 'categoryId', 'department']),
    NewMenuItem: object(dishInput, ['name', 'categoryId', 'department', 'price']),
    MenuItemUpdate: object(dishInput, []),
    Table: object({
        id: uuid, tableCode: { ...text, example: 'T1' }, tableType, isActive: flag, createdAt: timestamp,
    }, ['id', 'tableCode', 'tableType', 'isActive']),
    Checkout: object({
        mode: { ...choice('create', 'join', 'closed'), description: 'Choose a new code, enter the existing group code, or ask staff to order.' },
        version: checkoutVersion,
        expiresAt: { ...timestamp, description: 'Returned in join mode. Later orders do not extend this deadline.' },
    }, ['mode', 'version']),
    Seating: object({
        orderId: nullableId, generation: text,
        seating: { ...object({ expiresAt: timestamp }), nullable: true, description: 'Null when there is no active group code.' },
    }),
    LineInput: object({
        menuItemId: { ...uuid, example: '7fae724e-af27-5b08-855a-419474cb1637' },
        quantity: { ...integer, minimum: 1, maximum: 999, example: 2 },
    }),
    DineInOrder: orderRequest('DINE_IN'),
    OnlineOrder: orderRequest('ONLINE'),
    WalkInOrder: orderRequest('WALK_IN'),
    OrderLine: object({
        id: uuid, orderId: uuid, menuItemId: uuid, quantity: integer, priceSnapshot: decimal, createdAt: timestamp,
        menuItem: object({ name: text, price: decimal, isVeg: { ...flag, nullable: true } }, ['name', 'price']),
    }, ['id', 'menuItemId', 'quantity', 'priceSnapshot']),
    Order: object(orderFields, ['id', 'tableId', 'status', 'totalAmount']),
    PlacedOrder: object({
        ...orderFields, orderId: uuid, totalAmount: number, table: object({ tableCode: text }), checkout: ref('Checkout'),
    }, ['id', 'orderId', 'tableId', 'status', 'totalAmount', 'items', 'table']),
    Discount: object({
        type: choice('FIXED', 'PERCENT'),
        value: { ...number, minimum: 0, description: 'Up to 100 for PERCENT or the subtotal in rupees for FIXED.' },
    }),
    PaymentBill: object({
        orderId: uuid, tableId: uuid, totalAmount: number, discountAmount: number,
        finalPayable: number, paymentMethod, timestamp,
    }),
    Customer: object(customer),
    CustomerSummary: object({ ...customer, _count: object({ ledger: integer }), ledger: list(object({ createdAt: timestamp })) }),
    CustomerDetails: object({ ...customer, ledger: list(ref('CreditEntry')) }),
    CreditEntry: object({
        id: uuid, customerId: uuid, orderId: nullableId, amount: decimal, type: choice('CHARGE', 'PAYMENT'),
        description: nullableText, createdAt: timestamp, order: { ...object(orderFields, ['id', 'status']), nullable: true },
    }, ['id', 'customerId', 'amount', 'type', 'createdAt']),
    Settlement: object({
        id: uuid, customerId: uuid, orderId: nullableId, amount: decimal, method: paymentMethod,
        description: nullableText, createdAt: timestamp,
    }),
    LedgerInput: object({ amount: { ...number, minimum: 0, exclusiveMinimum: true }, description: text }, ['amount']),
    StockItem: object({ id: uuid, name: text, currentStock: integer, unit: text, minimumStock: integer, updatedAt: timestamp }),
    Purchase: object({
        itemName: text, quantity: integer, unit: { ...text, default: 'pcs' }, costPerUnit: number, totalCost: number,
        supplierName: text, supplierPhone: text,
    }, ['itemName', 'quantity']),
    StockMovement: object({
        id: uuid, inventoryItemId: uuid, type: choice(...Object.values(TransactionType)), quantity: integer,
        referenceId: nullableText, createdAt: timestamp, inventoryItem: ref('StockItem'),
    }),
    SalesReport: object({
        period, summary: object({ totalRevenue: number, totalOrders: integer, totalDiscount: number, netRevenue: number, totalDebtSettled: number }),
        byPaymentMethod: { type: 'object', additionalProperties: object({ count: integer, amount: number }) },
        byDepartment: { type: 'object', additionalProperties: object({
            revenue: number, items: integer, cash: number, online: number, credit: number,
            topItems: list(object({ name: text, quantity: integer, revenue: number })),
        }) },
    }),
    ProfitReport: object({ period, financials: object({ revenue: number, costs: number, profit: number, profitMargin: number }) }),
    CreditReport: object({
        totalOutstanding: number, customersWithDebt: integer, customers: list(object({ ...customer, totalDue: number })),
    }),
} satisfies Record<string, Schema>;
