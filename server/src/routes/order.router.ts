import express from 'express';
import { createOrder, getOrder, cancelOrder, updateOrderItem } from '../controllers/order.controller.js';
import { protect, isAdmin } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/', createOrder);
router.get('/:id', getOrder);
router.patch('/:id/cancel', protect, isAdmin, cancelOrder);
router.patch('/:id/items/:itemId', protect, isAdmin, updateOrderItem);

export default router;
