const { User, Skill, SwapRequest, Feedback } = require('../models');

async function listUsers(req, res, next) {
  try {
    const users = await User.findAll({
      include: [{ model: Skill, as: 'skills', attributes: ['id'] }],
      order: [['created_at', 'DESC']],
    });

    res.json({ total: users.length, users });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await user.destroy();
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
}

async function moderateSwapRequest(req, res, next) {
  try {
    const { action, reason } = req.body;
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: "action must be 'accept' or 'reject'" });
    }

    const swapRequest = await SwapRequest.findByPk(req.params.id);
    if (!swapRequest) return res.status(404).json({ message: 'Request not found' });

    swapRequest.status = action === 'accept' ? 'accepted' : 'rejected';
    swapRequest.moderated_by_admin = true;
    swapRequest.moderation_reason = reason || null;
    await swapRequest.save();

    res.json({ message: 'Request moderated', swap_request: swapRequest });
  } catch (err) {
    next(err);
  }
}

async function stats(req, res, next) {
  try {
    const [users, skills, swaps, feedback] = await Promise.all([
      User.count(),
      Skill.count(),
      SwapRequest.count(),
      Feedback.count(),
    ]);
    res.json({ users, skills, swap_requests: swaps, feedback });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, deleteUser, moderateSwapRequest, stats };
