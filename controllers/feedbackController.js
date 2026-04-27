const { Feedback, SwapRequest, Skill, User } = require('../models');

async function create(req, res, next) {
  try {
    const { swap_request_id, receiver_id, rating, review_text } = req.body;

    if (!swap_request_id || !receiver_id || rating === undefined) {
      return res.status(400).json({ message: 'swap_request_id, receiver_id and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const swapRequest = await SwapRequest.findByPk(swap_request_id, {
      include: [{ model: Skill, as: 'requested_skill' }],
    });

    if (!swapRequest || swapRequest.status !== 'completed') {
      return res.status(400).json({ message: 'Swap request must be completed before feedback' });
    }

    const skillOwnerId = swapRequest.requested_skill.user_id;
    const isParticipant =
      swapRequest.requester_id === req.user.sub || skillOwnerId === req.user.sub;
    if (!isParticipant) {
      return res.status(403).json({ message: 'Only swap participants can leave feedback' });
    }

    const validReceiver = receiver_id === swapRequest.requester_id || receiver_id === skillOwnerId;
    if (!validReceiver || receiver_id === req.user.sub) {
      return res.status(400).json({ message: 'Invalid receiver for this swap' });
    }

    const existing = await Feedback.findOne({
      where: { swap_request_id, giver_id: req.user.sub },
    });
    if (existing) {
      return res.status(400).json({ message: 'You have already left feedback for this swap' });
    }

    const feedback = await Feedback.create({
      swap_request_id,
      giver_id: req.user.sub,
      receiver_id,
      rating,
      review_text,
    });

    res.status(201).json(feedback);
  } catch (err) {
    next(err);
  }
}

async function getForUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const reviews = await Feedback.findAll({
      where: { receiver_id: userId },
      include: [{ model: User, as: 'giver', attributes: ['id', 'first_name', 'last_name'] }],
      order: [['created_at', 'DESC']],
    });

    const averageRating = reviews.length
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

    res.json({
      user_id: userId,
      average_rating: Number(averageRating.toFixed(2)),
      total_reviews: reviews.length,
      reviews,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, getForUser };
