import express from 'express';
import * as tableController from '../controllers/table.controller.js';
import { protect, isAdmin } from '../middleware/auth.middleware.js';
import { seating } from '../controllers/seating.controller.js';

const router = express.Router();

router.get('/', protect, tableController.getAllTables);
router.delete('/:id', protect, tableController.deleteTable);
router.post('/generate-qr', protect, isAdmin, tableController.generateQR);
router.post('/init', protect, isAdmin, tableController.initVirtualTable);
router.get('/:id/seating', protect, isAdmin, seating);
router.post('/:id/seating', protect, isAdmin, seating);
router.get('/lookup', tableController.lookupTable);
router.get('/:id/has-active-order', protect, tableController.hasActiveOrder);

export default router;
