const router = require('express').Router();
const { body, param } = require('express-validator');
const c = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const createRules = [
  body('items').isArray({ min: 1 }).withMessage('Cart cannot be empty'),
  body('items.*.product').isMongoId().withMessage('Invalid product id'),
  body('items.*.quantity').isInt({ min: 1, max: 20 }).withMessage('Quantity must be 1-20'),
  body('shipping.name').trim().notEmpty().withMessage('Name required'),
  body('shipping.email').isEmail().withMessage('Valid email required'),
  body('shipping.phone').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
  body('shipping.address').trim().notEmpty().withMessage('Address required'),
  body('shipping.city').trim().notEmpty().withMessage('City required'),
  body('shipping.pincode').matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
  body('paymentMethod').optional().isIn(['COD', 'UPI', 'Card']).withMessage('Invalid payment method'),
];

router.use(protect);
router.post('/', createRules, validate, c.createOrder);
router.get('/mine', c.myOrders);
router.get('/', authorize('admin'), c.allOrders);
router.get('/:id', param('id').isMongoId(), validate, c.getOrder);
router.patch('/:id/cancel', param('id').isMongoId(), validate, c.cancelMine);
router.patch('/:id/status', authorize('admin'), param('id').isMongoId(),
  body('status').isIn(['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled']).withMessage('Invalid status'),
  validate, c.updateStatus);

module.exports = router;
