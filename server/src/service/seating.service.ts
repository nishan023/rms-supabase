import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Prisma, Table } from '@prisma/client';
import { config } from '../config/env.js';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/appError.js';

const lifetime = 2 * 60 * 60 * 1000;
type Tx = Prisma.TransactionClient;
type Seat = { digest: string; orderId: string; expires: number; failures: number; retryAt: number };

function mac(value: string) {
    return createHmac('sha256', config.jwtSecret).update(value).digest('hex');
}

// qrToken is private table state. Only the table name appears on the printed QR.
// A keyed digest allows comparison across tables without storing the short code.
function encode(seat: Seat) {
    return ['seat2', seat.digest, seat.orderId, seat.expires, seat.failures, seat.retryAt].join('.');
}

function activeSeat(token: string): Seat | null {
    const match = /^seat2\.([a-f0-9]{64})\.([a-f0-9-]{36})\.(\d{13})\.(\d+)\.(\d+)$/.exec(token);
    if (!match || Number(match[3]) <= Date.now()) return null;
    return {
        digest: match[1]!, orderId: match[2]!, expires: Number(match[3]),
        failures: Number(match[4]), retryAt: Number(match[5]),
    };
}

export function checkoutState(table: Table, orderId: string | null) {
    // Bind every checkout to the bill (or empty table) it saw. Old tabs must
    // never silently create another bill after payment or cancellation.
    const version = mac(`checkout/v2/${table.id}/${orderId ?? table.qrToken}`);
    if (!table.isActive || table.tableType !== 'PHYSICAL') return { mode: 'closed', version } as const;
    if (!orderId) return { mode: 'create', version } as const;
    const seat = activeSeat(table.qrToken);
    if (seat?.orderId !== orderId) return { mode: 'closed', version } as const;
    return { mode: 'join', version, expiresAt: new Date(seat.expires).toISOString() } as const;
}

function codeDigest(input?: string) {
    if (!input || !/^[0-9]{4,}$/.test(input)) {
        throw new AppError('Enter a group code with at least 4 digits.', 403);
    }
    return mac('group-code/v2/' + input);
}

export async function startSeating(tx: Tx, table: Table, orderId: string, input?: string) {
    const digest = codeDigest(input);
    // Different tables lock different rows. Serialize claims for the same code
    // as well, then read committed state after any competing claim finishes.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${digest}, 0))`;
    const matches = await tx.table.findMany({
        where: { qrToken: { startsWith: `seat2.${digest}.` } },
        select: { qrToken: true },
    });
    if (matches.some(row => activeSeat(row.qrToken))) {
        throw new AppError('That code is in use. Choose a different group code.', 409);
    }
    const qrToken = encode({ digest, orderId, expires: Date.now() + lifetime, failures: 0, retryAt: 0 });
    await tx.table.update({ where: { id: table.id }, data: { qrToken } });
    return { ...table, qrToken };
}

// Both receipt reads and orders use the same counter under the table lock.
// Return a failed guess so the transaction commits its counter before throwing.
export async function checkSeatingCode(tx: Tx, table: Table, orderId: string, input?: string) {
    const seat = activeSeat(table.qrToken);
    if (!table.isActive || !seat || seat.orderId !== orderId) {
        throw new AppError('Guest ordering has ended for this bill. Please ask staff for help.', 403);
    }
    const now = Date.now();
    const wait = (until: number) => new AppError(
        `Too many incorrect codes. Try again in ${Math.ceil((until - now) / 1000)} seconds.`, 429);
    if (seat.retryAt > now) throw wait(seat.retryAt);
    const correct = timingSafeEqual(Buffer.from(codeDigest(input)), Buffer.from(seat.digest));
    if (correct && !seat.failures) return;
    seat.failures = correct ? 0 : seat.failures + 1;
    seat.retryAt = seat.failures < 5 ? 0 : now + 60_000 * Math.min(15, 2 ** (seat.failures - 5));
    await tx.table.update({ where: { id: table.id }, data: { qrToken: encode(seat) } });
    if (seat.retryAt) return wait(seat.retryAt);
    if (!correct) return new AppError('Incorrect group code. Check with the person who ordered first.', 403);
}

// Serialize guest orders, staff orders, code changes and checkout on the same row.
export async function lockTable(tx: Tx, tableId: string) {
    const [table] = await tx.$queryRaw<Table[]> `
        SELECT * FROM "tables" WHERE id = ${tableId}::uuid FOR UPDATE
    `;
    if (!table) throw new AppError('Table not found', 404);
    return table;
}

type Change = { action: 'revoke'; orderId: string; generation: string };

export async function manageSeating(tableId: string, change?: Change) {
    return prisma.$transaction(async tx => {
        const table = await lockTable(tx, tableId);
        if (table.tableType !== 'PHYSICAL' || !table.isActive) {
            throw new AppError('Choose an active physical table.', 400);
        }
        const orders = await tx.order.findMany({
            where: { tableId, status: { in: ['pending', 'preparing', 'served'] } },
            select: { id: true },
            take: 2,
        });
        if (orders.length > 1) throw new AppError('Resolve the duplicate open bills first.', 409);
        const orderId = orders[0]?.id ?? null;
        const state = checkoutState(table, orderId);
        if (change) {
            if (state.mode !== 'join' || change.orderId !== orderId || change.generation !== state.version) {
                throw new AppError('This table changed. Reopen the panel to check the current bill.', 409);
            }
            await tx.table.update({ where: { id: tableId }, data: { qrToken: randomUUID() } });
        }
        return {
            orderId, generation: state.version,
            seating: !change && state.mode === 'join' ? { expiresAt: state.expiresAt } : null,
        };
    });
}

// Called inside the same transaction that pays or cancels the order. If a new
// item arrived while staff were checking out, require a fresh bill first.
export async function closeSeating(tx: Tx, order: { id: string; tableId: string; updatedAt: Date }) {
    const table = await lockTable(tx, order.tableId);
    const current = await tx.order.findUnique({ where: { id: order.id } });
    if (!current || current.status === 'paid' || current.status === 'cancelled' ||
        current.updatedAt.getTime() !== order.updatedAt.getTime()) {
        throw new AppError('The bill changed. Refresh orders and check the total before continuing.', 409);
    }
    if (table.tableType === 'PHYSICAL') {
        await tx.table.update({ where: { id: table.id }, data: { qrToken: randomUUID() } });
    }
}
