const { Op } = require('sequelize');
const { User, Skill, SwapRequest, Feedback } = require('../models');

async function getById(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{ model: Skill, as: 'skills' }],
    });

    if (!user) return res.status(404).json({ message: 'User not found' });

    const mySkillIds = (user.skills || []).map((s) => s.id);

    const [feedbacks, sentCount, receivedCount, completedCount] = await Promise.all([
      Feedback.findAll({ where: { receiver_id: user.id } }),
      SwapRequest.count({ where: { requester_id: user.id } }),
      mySkillIds.length
        ? SwapRequest.count({ where: { requested_skill_id: { [Op.in]: mySkillIds } } })
        : 0,
      SwapRequest.count({
        where: {
          status: 'completed',
          [Op.or]: [
            { requester_id: user.id },
            mySkillIds.length ? { requested_skill_id: { [Op.in]: mySkillIds } } : { id: null },
          ],
        },
      }),
    ]);

    const averageRating = feedbacks.length
      ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length
      : 0;

    res.json({
      ...user.toJSON(),
      stats: {
        average_rating: Number(averageRating.toFixed(2)),
        total_reviews: feedbacks.length,
        skills_count: mySkillIds.length,
        swaps_sent: sentCount,
        swaps_received: receivedCount,
        swaps_completed: completedCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    if (parseInt(req.params.id, 10) !== req.user.sub && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const updatable = ['first_name', 'last_name', 'bio', 'location', 'profile_picture_url'];
    for (const field of updatable) {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    }

    await user.save();
    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    if (parseInt(req.params.id, 10) !== req.user.sub && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await user.destroy();
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getById, update, remove };
