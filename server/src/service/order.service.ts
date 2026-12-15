import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/appError.js';
import { checkoutState, checkSeatingCode, closeSeating, lockTable, startSeating } from './seating.service.js';
import { deductStockForOrderService, restoreStockForOrderService } from './inventory.service.js';

const orderSchema = z.object({
    customerType: z.enum(['DINE_IN', 'WALK_IN', 'ONLINE']),
    tableCode: z.string().trim().min(1).max(100).optional(),
    items: z.array(z.object({
        menuItemId: z.uuid(),
        quantity: z.number().int().positive().max(999),
    })).min(1).max(200),
    customerName: z.string().trim().max(150).optional(),
    mobileNumber: z.string().trim().max(32).optional(),
});

// Only the authenticated staff controller may supply the staff variant.
type OrderAccess = { source: 'guest'; code: string | undefined; version: string | undefined } | { source: 'staff' };

export async function createOrUpdateOrderService(input: unknown, access: OrderAccess) {
    const parsed = orderSchema.safeParse(input);
    if (!parsed.success) throw new AppError('Invalid order. Check the items and quantities.', 400);
    const { tableCode, items, mobileNumber, customerName, customerType } = parsed.data;
    if (customerType === 'WALK_IN' && access.source !== 'staff') {
        throw new AppError('Walk-in orders require staff access.', 403);
    }
    if (customerType === 'DINE_IN' ? !tableCode : tableCode !== undefined) {
        throw new AppError('Only dine-in orders can specify a table.', 400);
    }

    const result = await prisma.$transaction(async tx => {
        let tableId: string;
        if (customerType === 'DINE_IN') {
            const target = await tx.table.findUnique({
                where: { tableCode: tableCode!.toUpperCase() }, select: { id: true },
            });
            if (!target) throw new AppError('Table not found.', 404);
            tableId = target.id;
        } else {
            // A name, phone number or virtual table must never select a physical bill.
            const walkIn = customerType === 'WALK_IN' && (mobileNumber || customerName)
                ? await tx.order.findFirst({
                    where: {
                        status: { in: ['pending', 'preparing', 'served'] },
                        table: { tableType: 'WALK_IN' },
                        ...(mobileNumber ? { customerPhone: mobileNumber } : { customerName: customerName! }),
                    },
                    select: { tableId: true },
                }) : null;
            if (walkIn) {
                tableId = walkIn.tableId;
            } else {
                const code = customerType === 'ONLINE'
                    ? `ONLINE-${mobileNumber || randomUUID()}` : `WALKIN-${randomUUID()}`;
                const virtual = await tx.table.upsert({
                    where: { tableCode: code }, update: {},
                    create: { tableCode: code, tableType: customerType, qrToken: randomUUID() },
                });
                tableId = virtual.id;
            }
        }

        let table = await lockTable(tx, tableId);
        const expectedType = customerType === 'DINE_IN' ? 'PHYSICAL' : customerType;
        if (!table.isActive || table.tableType !== expectedType) {
            throw new AppError('This table is unavailable for this type of order.', 403);
        }
        const active = await tx.order.findMany({
            where: { tableId, status: { in: ['pending', 'preparing', 'served'] } },
            select: { id: true }, take: 2,
        });
        if (active.length > 1) throw new AppError('Multiple open bills. Please ask staff for help.', 409);
        const orderId = active[0]?.id ?? randomUUID();
        const guestTable = table.tableType === 'PHYSICAL' && access.source === 'guest';
        if (guestTable) {
            const state = checkoutState(table, active[0]?.id ?? null);
            if (state.mode === 'closed') {
                throw new AppError('Guest ordering has ended for this bill. Please ask staff for help.', 403);
            }
            if (!access.code || state.version !== access.version) {
                throw new AppError('The table changed. Check your group code before ordering.', 403);
            }
            if (state.mode === 'create') {
                table = await startSeating(tx, table, orderId, access.code);
            } else {
                const denied = await checkSeatingCode(tx, table, orderId, access.code);
                if (denied) return denied;
            }
        }

        const menu = await tx.menuItem.findMany({
            where: { id: { in: items.map(item => item.menuItemId) }, isAvailable: true },
            select: { id: true, price: true },
        });
        const prices = new Map(menu.map(item => [item.id, item.price]));
        if (items.some(item => !prices.has(item.menuItemId))) {
            throw new AppError('One or more dishes are unavailable. Please refresh the menu.', 409);
        }

        const customer = mobileNumber ? await tx.customer.findUnique({
            where: { phoneNumber: mobileNumber }, select: { id: true },
        }) : null;
        const details = {
            ...(customerName && { customerName }),
            ...(mobileNumber && { customerPhone: mobileNumber }),
            ...(customer && { customerId: customer.id }),
        };
        const order = active[0]
            ? await tx.order.update({
                where: { id: active[0].id },
                data: { status: 'pending', ...(access.source === 'staff' ? details : {}) },
            })
            : await tx.order.create({ data: { id: orderId, tableId, status: 'pending', ...details } });

        for (const { menuItemId, quantity } of items) {
            const existing = await tx.orderItem.findFirst({ where: { orderId: order.id, menuItemId } });
            if (existing) {
                await tx.orderItem.update({
                    where: { id: existing.id }, data: { quantity: { increment: quantity } },
                });
            } else {
                await tx.orderItem.create({
                    data: { orderId: order.id, menuItemId, quantity, priceSnapshot: prices.get(menuItemId)! },
                });
            }
        }

        const lines = await tx.orderItem.findMany({ where: { orderId: order.id } });
        const totalAmount = lines.reduce((sum, line) => sum + Number(line.priceSnapshot) * line.quantity, 0);
        await deductStockForOrderService(order.id, items, tx);
        const full = await tx.order.update({
            where: { id: order.id }, data: { totalAmount },
            include: {
                items: { include: { menuItem: { select: { name: true, price: true } } } },
                table: { select: { tableCode: true } },
            },
        });
        return {
            message: 'Order placed successfully',
            order: {
                ...full, orderId: full.id, totalAmount,
                ...(guestTable && { checkout: checkoutState(table, order.id) }),
            },
        };
    }, { timeout: 30000 });
    if (result instanceof AppError) throw result;
    return result;
}

export const getOrderService = async (id: string, code?: string) => {
    const result = await prisma.$transaction(async tx => {
        const target = await tx.order.findUnique({ where: { id }, select: { tableId: true } });
        if (!target) throw new AppError('Order not found', 404);
        const table = await lockTable(tx, target.tableId);
        if (table.tableType === 'PHYSICAL') {
            const denied = await checkSeatingCode(tx, table, id, code);
            if (denied) return denied;
        }
        const order = await tx.order.findUnique({
            where: { id },
            include: { items: { include: { menuItem: { select: { name: true, price: true, isVeg: true } } } } },
        });
        if (!order) throw new AppError('Order not found', 404);
        if (table.tableType === 'PHYSICAL' && (order.status === 'paid' || order.status === 'cancelled')) {
            throw new AppError('This bill has been closed.', 403);
        }
        return { order };
    });
    if (result instanceof AppError) throw result;
    return result;
};

export const cancelOrderService = async (orderId: string) => {
    return prisma.$transaction(async tx => {
        const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
        if (!order) throw new AppError('Order not found', 404);
        await closeSeating(tx, order);
        await restoreStockForOrderService(order.id, order.items, tx);
        const cancelled = await tx.order.update({
            where: { id: orderId }, data: { status: 'cancelled' }, include: { items: true },
        });
        return { message: 'Order cancelled successfully', order: cancelled };
    });
};

export const updateOrderItemQuantityService = async (orderId: string, menuItemId: string, action: 'increment' | 'decrement') => {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new AppError('Order not found', 404);
    if (order.status === 'cancelled' || order.status === 'served' || order.status === 'paid') {
        throw new AppError('Cannot modify items for this order status', 400);
    }

    const item = order.items.find(i => i.menuItemId === menuItemId);
    if (!item) throw new AppError('Item not found in order', 404);

    if (action === 'decrement' && item.quantity <= 1) {
        // Remove item if qty becomes 0
        await prisma.orderItem.delete({ where: { id: item.id } });

        // Restore stock for 1 unit
        try {
            await import('./inventory.service.js').then(s => s.restoreStockForOrderService(orderId, [{ menuItemId, quantity: 1 }]));
        } catch (e) { }
    } else {
        const adjustment = action === 'increment' ? 1 : -1;
        await prisma.orderItem.update({
            where: { id: item.id },
            data: { quantity: { increment: adjustment } }
        });

        // Update inventory
        try {
            if (action === 'increment') {
                await import('./inventory.service.js').then(s => s.deductStockForOrderService(orderId, [{ menuItemId, quantity: 1 }]));
            } else {
                await import('./inventory.service.js').then(s => s.restoreStockForOrderService(orderId, [{ menuItemId, quantity: 1 }]));
            }
        } catch (e) { }
    }

    // Recalculate Total
    const allItems = await prisma.orderItem.findMany({ where: { orderId } });
    const newTotal = allItems.reduce((acc, i) => acc + (Number(i.priceSnapshot) * i.quantity), 0);

    const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { totalAmount: newTotal },
        include: { items: { include: { menuItem: true } } }
    });


    return { message: 'Order updated', order: updatedOrder };
};
