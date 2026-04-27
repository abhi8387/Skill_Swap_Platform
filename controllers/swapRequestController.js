const { SwapRequest, Skill, User } = require('../models');

const includeFull = [
  { model: User, as: 'requester', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Skill, as: 'requested_skill', include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name'] }] },
  { model: Skill, as: 'offered_skill' },
];

async function create(req, res, next) {
  try {
    const { requested_skill_id, offered_skill_id, message } = req.body;
    if (!requested_skill_id || !offered_skill_id) {
      return res.status(400).json({ message: 'requested_skill_id and offered_skill_id are required' });
    }

    const requested = await Skill.findByPk(requested_skill_id);
    const offered = await Skill.findByPk(offered_skill_id);

    if (!requested || !offered) {
      return res.status(400).json({ message: 'Invalid skill IDs' });
    }

    if (offered.user_id !== req.user.sub) {
      return res.status(400).json({ message: 'You can only offer your own skills' });
    }

    if (requested.user_id === req.user.sub) {
      return res.status(400).json({ message: 'Cannot request your own skill' });
    }

    const existing = await SwapRequest.findOne({
      where: {
        requester_id: req.user.sub,
        requested_skill_id,
        offered_skill_id,
        status: 'pending',
      },
    });
    if (existing) {
      return res.status(400).json({ message: 'A pending request for this pair already exists' });
    }

    const swapRequest = await SwapRequest.create({
      requester_id: req.user.sub,
      requested_skill_id,
      offered_skill_id,
      message,
      status: 'pending',
    });

    res.status(201).json(swapRequest);
  } catch (err) {
    next(err);
  }
}

async function incoming(req, res, next) {
  try {
    const mySkills = await Skill.findAll({ where: { user_id: req.user.sub }, attributes: ['id'] });
    const skillIds = mySkills.map((s) => s.id);

    const requests = await SwapRequest.findAll({
      where: { requested_skill_id: skillIds },
      include: includeFull,
      order: [['created_at', 'DESC']],
    });

    res.json({ requests });
  } catch (err) {
    next(err);
  }
}

async function outgoing(req, res, next) {
  try {
    const requests = await SwapRequest.findAll({
      where: { requester_id: req.user.sub },
      include: includeFull,
      order: [['created_at', 'DESC']],
    });

    res.json({ requests });
  } catch (err) {
    next(err);
  }
}

async function ensureCanModerate(req, swapRequest) {
  const requested = swapRequest.requested_skill || (await Skill.findByPk(swapRequest.requested_skill_id));
  return requested && requested.user_id === req.user.sub;
}

async function accept(req, res, next) {
  try {
    const swapRequest = await SwapRequest.findByPk(req.params.id, { include: includeFull });
    if (!swapRequest) return res.status(404).json({ message: 'Request not found' });

    if (!(await ensureCanModerate(req, swapRequest))) {
      return res.status(403).json({ message: 'Only the skill owner can accept' });
    }

    if (swapRequest.status !== 'pending') {
      return res.status(400).json({ message: `Cannot accept a ${swapRequest.status} request` });
    }

    swapRequest.status = 'accepted';
    await swapRequest.save();

    res.json({ message: 'Request accepted', swap_request: swapRequest });
  } catch (err) {
    next(err);
  }
}

async function reject(req, res, next) {
  try {
    const swapRequest = await SwapRequest.findByPk(req.params.id, { include: includeFull });
    if (!swapRequest) return res.status(404).json({ message: 'Request not found' });

    if (!(await ensureCanModerate(req, swapRequest))) {
      return res.status(403).json({ message: 'Only the skill owner can reject' });
    }

    if (swapRequest.status !== 'pending') {
      return res.status(400).json({ message: `Cannot reject a ${swapRequest.status} request` });
    }

    swapRequest.status = 'rejected';
    await swapRequest.save();

    res.json({ message: 'Request rejected', swap_request: swapRequest });
  } catch (err) {
    next(err);
  }
}

async function complete(req, res, next) {
  try {
    const swapRequest = await SwapRequest.findByPk(req.params.id, { include: includeFull });
    if (!swapRequest) return res.status(404).json({ message: 'Request not found' });

    const requestedSkill = swapRequest.requested_skill || (await Skill.findByPk(swapRequest.requested_skill_id));
    const isParticipant =
      swapRequest.requester_id === req.user.sub ||
      (requestedSkill && requestedSkill.user_id === req.user.sub);

    if (!isParticipant) {
      return res.status(403).json({ message: 'Only participants can complete the swap' });
    }

    if (swapRequest.status !== 'accepted') {
      return res.status(400).json({ message: 'Only accepted requests can be completed' });
    }

    swapRequest.status = 'completed';
    await swapRequest.save();

    res.json({ message: 'Swap marked as completed', swap_request: swapRequest });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, incoming, outgoing, accept, reject, complete };
