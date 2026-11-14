const router = require('express').Router();
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');
const reviews = require('../controllers/reviewController');
const admin = require('../controllers/adminController');
const contact = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

// Reviews  (mounted at /api)
router.get('/products/:id/reviews', param('id').isMongoId(), validate, reviews.list);
router.post('/products/:id/reviews', protect, param('id').isMongoId(),
  [body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'), body('comment').optional().isLength({ max: 500 }).withMessage('Comment max 500 characters')],
  validate, reviews.upsert);
router.delete('/reviews/:reviewId', protect, param('reviewId').isMongoId(), validate, reviews.remove);

// Admin dashboard
router.get('/admin/stats', protect, authorize('admin'), admin.stats);

// Contact form
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 1000 : 10, message: { success: false, message: 'Too many messages, try later.' } });
router.post('/contact', contactLimiter,
  [body('name').trim().notEmpty().withMessage('Name required'), body('email').isEmail().withMessage('Valid email required'),
   body('subject').trim().notEmpty().withMessage('Subject required'), body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Message must be 5-2000 characters')],
  validate, contact.create);
router.get('/contact', protect, authorize('admin'), contact.list);
router.delete('/contact/:id', protect, authorize('admin'), param('id').isMongoId(), validate, contact.remove);

module.exports = router;
