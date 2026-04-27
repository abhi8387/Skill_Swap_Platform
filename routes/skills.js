const router = require('express').Router();
const { create, list, listMine, getById, update, remove } = require('../controllers/skillController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', list);
router.get('/mine', authenticateToken, listMine);
router.get('/:id', getById);
router.post('/', authenticateToken, create);
router.put('/:id', authenticateToken, update);
router.delete('/:id', authenticateToken, remove);

module.exports = router;
