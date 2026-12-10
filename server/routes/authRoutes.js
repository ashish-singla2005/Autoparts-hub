const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

router.post('/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate, c.register);

router.post('/login',
  [body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(), body('password').notEmpty().withMessage('Password required')],
  validate, c.login);

router.get('/me', protect, c.me);
// [VIVA: MULTER] Profile photo upload (field name 'avatar'), only for a logged-in user.
router.post('/avatar', protect, upload.single('avatar'), c.uploadAvatar);
router.post('/wishlist/:productId', protect, c.toggleWishlist);
router.put('/profile', protect, [body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters')], validate, c.updateProfile);
router.put('/password', protect, [body('currentPassword').notEmpty().withMessage('Current password required'), body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')], validate, c.changePassword);
router.get('/users', protect, authorize('admin'), c.listUsers);

module.exports = router;
