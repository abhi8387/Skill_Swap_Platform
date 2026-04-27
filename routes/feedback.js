const router = require('express').Router();
const { create, getForUser } = require('../controllers/feedbackController');
const { authenticateToken } = require('../middleware/auth');

router.post('/', authenticateToken, create);
router.get('/user/:id', getForUser);

module.exports = router;
