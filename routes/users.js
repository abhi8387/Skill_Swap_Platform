const router = require('express').Router();
const { getById, update, remove } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

router.get('/:id', getById);
router.put('/:id', authenticateToken, update);
router.delete('/:id', authenticateToken, remove);

module.exports = router;
