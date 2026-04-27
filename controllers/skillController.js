const { Op } = require('sequelize');
const { Skill, User } = require('../models');

async function create(req, res, next) {
  try {
    const { skill_name, category, level, description, availability } = req.body;
    if (!skill_name || !level) {
      return res.status(400).json({ message: 'skill_name and level are required' });
    }

    const skill = await Skill.create({
      user_id: req.user.sub,
      skill_name,
      category,
      level,
      description,
      availability,
    });

    res.status(201).json(skill);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { category, level, q, limit = 20, offset = 0 } = req.query;
    const where = {};
    if (category) where.category = category;
    if (level) where.level = level;
    if (q) {
      const like = `%${q}%`;
      where[Op.or] = [
        { skill_name: { [Op.like]: like } },
        { description: { [Op.like]: like } },
        { category: { [Op.like]: like } },
      ];
    }

    const cappedLimit = Math.min(Number(limit) || 20, 100);
    const parsedOffset = Number(offset) || 0;

    const { rows, count } = await Skill.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name'] }],
      limit: cappedLimit,
      offset: parsedOffset,
      order: [['created_at', 'DESC']],
    });

    res.json({
      total: count,
      limit: cappedLimit,
      offset: parsedOffset,
      skills: rows,
    });
  } catch (err) {
    next(err);
  }
}

async function listMine(req, res, next) {
  try {
    const skills = await Skill.findAll({ where: { user_id: req.user.sub } });
    res.json({ skills });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const skill = await Skill.findByPk(req.params.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name'] }],
    });
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    res.json(skill);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const skill = await Skill.findByPk(req.params.id);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });

    if (skill.user_id !== req.user.sub && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const updatable = ['skill_name', 'category', 'level', 'description', 'availability'];
    for (const field of updatable) {
      if (req.body[field] !== undefined) skill[field] = req.body[field];
    }

    await skill.save();
    res.json({ message: 'Skill updated', skill });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const skill = await Skill.findByPk(req.params.id);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });

    if (skill.user_id !== req.user.sub && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await skill.destroy();
    res.json({ message: 'Skill deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, listMine, getById, update, remove };
