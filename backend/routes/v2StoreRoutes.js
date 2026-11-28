const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');
const { validate, validateObjectId } = require('../middleware/validate');
const { id } = require('../middleware/dashboardFields');
const { idList } = require('../utils/v2Validation');
const store = require('../controllers/storeController');

const router = express.Router();
const student = authorize('student');
// Use an account-specific checkout quota alongside the global API quota.
const checkoutLimit = rateLimit({
  windowMs: 15 * 60000, limit: 20, standardHeaders: true, legacyHeaders: false,
  keyGenerator: req => req.user.id,
  handler: (req, res) => res.status(429).json({ message: 'Too many checkout attempts. Try again later.' }),
});

router.get('/wishlist', protect, student, store.wishlist);
router.post('/wishlist', protect, student, id('courseId'), validate, store.addWish);
router.delete('/wishlist/:courseId', protect, student, validateObjectId('courseId'), store.removeWish);
router.get('/cart', protect, student, store.cart);
router.post('/cart', protect, student, id('courseId'), validate, store.addCart);
router.delete('/cart/:courseId', protect, student, validateObjectId('courseId'), store.removeCart);
router.post('/checkout', protect, student, checkoutLimit, idList('courseIds', 1, 100).optional(), validate, store.checkout);
router.get('/orders', protect, student, store.orders);
router.get('/instructor/sales', protect, authorize('admin', 'instructor'), store.sales);

module.exports = router;
