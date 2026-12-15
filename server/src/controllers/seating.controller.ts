import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/appError.js';
import { manageSeating } from '../service/seating.service.js';

const changeSchema = z.object({
    action: z.literal('revoke'),
    orderId: z.uuid(),
    generation: z.string().min(1),
});

export const seating: RequestHandler = async (req, res, next) => {
    try {
        const id = z.uuid().safeParse(req.params.id);
        if (!id.success) throw new AppError('Invalid table ID.', 400);
        const change = req.method === 'POST' ? changeSchema.safeParse(req.body) : undefined;
        if (change && !change.success) throw new AppError('Invalid seating request.', 400);
        res.set('Cache-Control', 'no-store').json(await manageSeating(id.data, change?.data));
    } catch (error) {
        next(error);
    }
};
