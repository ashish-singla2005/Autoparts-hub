const router = require('express').Router();
const { body, param } = require('express-validator');
const c = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

const CATEGORIES = ['Engine', 'Brakes', 'Electrical', 'Suspension', 'Tyres', 'Accessories'];
const createRules = [
  body('name').trim().notEmpty().withMessage('Name required'),
  body('brand').trim().notEmpty().withMessage('Brand required'),
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('partNumber').trim().notEmpty().withMessage('Part number required'),
];
const idRule = param('id').isMongoId().withMessage('Invalid product id');

router.get('/', c.getProducts);
router.get('/:id', idRule, validate, c.getProduct);

// Admin only. multer parses multipart/form-data BEFORE validation so body fields exist.
// [VIVA: MULTER + AUTHORIZATION] upload.single('image') reads the image; authorize('admin') allows only admins.
router.post('/', protect, authorize('admin'), upload.single('image'), createRules, validate, c.createProduct);
router.put('/:id', protect, authorize('admin'), upload.single('image'), idRule,
  [body('category').optional().isIn(CATEGORIES), body('price').optional().isFloat({ min: 0 }), body('stock').optional().isInt({ min: 0 })],
  validate, c.updateProduct);
router.delete('/:id', protect, authorize('admin'), idRule, validate, c.deleteProduct);

module.exports = router;
