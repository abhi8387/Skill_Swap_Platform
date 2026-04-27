const router = require('express').Router();
const { listUsers, deleteUser, moderateSwapRequest, stats } = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.use(authenticateToken, requireAdmin);

router.get('/stats', stats);
router.get('/users', listUsers);
router.delete('/users/:id', deleteUser);
router.patch('/swap-requests/:id/moderate', moderateSwapRequest);

module.exports = router;
