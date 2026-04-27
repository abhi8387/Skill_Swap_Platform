const router = require('express').Router();
const { create, incoming, outgoing, accept, reject, complete } = require('../controllers/swapRequestController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.post('/', create);
router.get('/incoming', incoming);
router.get('/outgoing', outgoing);
router.patch('/:id/accept', accept);
router.patch('/:id/reject', reject);
router.patch('/:id/complete', complete);

module.exports = router;
