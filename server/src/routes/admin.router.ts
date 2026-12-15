import express from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as creditController from '../controllers/credit.controller.js';
import { protect, isAdmin } from '../middleware/auth.middleware.js';
import { createStaffOrder } from '../controllers/order.controller.js';

const router = express.Router();

router.post('/orders', protect, isAdmin, createStaffOrder);
router.get('/orders/active', protect, adminController.getActiveOrders);
router.get('/orders/history', protect, adminController.getOrderHistory);
router.patch('/orders/:orderId/serve', protect, adminController.serveOrder);
router.patch('/orders/:orderId/preparing', protect, adminController.preparingOrder);
router.get('/orders/:orderId/bill', protect, adminController.getBill);


router.post('/orders/:orderId/items', protect, adminController.addItemsToOrder);
router.patch('/orders/:orderId/items/:menuItemId/reduce', protect, adminController.reduceOrderItem);
router.delete('/orders/:orderId/items/:menuItemId', protect, adminController.cancelOrderItem);


router.post('/credit-accounts', protect, creditController.createAccount);
router.get('/credit-accounts', protect, creditController.listAccounts);
router.get('/credit-accounts/search', protect, creditController.searchAccounts);
router.get('/credit-accounts/:accountId', protect, creditController.getAccountDetails);
router.patch('/credit-accounts/:accountId', protect, creditController.updateAccount);
router.delete('/credit-accounts/:accountId', protect, creditController.deleteAccount);
router.post('/credit-accounts/:accountId/payment', protect, creditController.recordPayment);
router.post('/credit-accounts/:accountId/charge', protect, creditController.recordCharge);


export default router;
