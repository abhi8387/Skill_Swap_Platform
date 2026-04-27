const sequelize = require('../config/database');
const User = require('./User');
const Skill = require('./Skill');
const SwapRequest = require('./SwapRequest');
const Feedback = require('./Feedback');

User.hasMany(Skill, { foreignKey: 'user_id', as: 'skills', onDelete: 'CASCADE' });
Skill.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(SwapRequest, { foreignKey: 'requester_id', as: 'sent_requests', onDelete: 'CASCADE' });
SwapRequest.belongsTo(User, { foreignKey: 'requester_id', as: 'requester' });

SwapRequest.belongsTo(Skill, { foreignKey: 'requested_skill_id', as: 'requested_skill' });
SwapRequest.belongsTo(Skill, { foreignKey: 'offered_skill_id', as: 'offered_skill' });

Skill.hasMany(SwapRequest, { foreignKey: 'requested_skill_id', as: 'incoming_requests' });
Skill.hasMany(SwapRequest, { foreignKey: 'offered_skill_id', as: 'outgoing_requests' });

SwapRequest.hasMany(Feedback, { foreignKey: 'swap_request_id', as: 'feedbacks', onDelete: 'CASCADE' });
Feedback.belongsTo(SwapRequest, { foreignKey: 'swap_request_id', as: 'swap_request' });

Feedback.belongsTo(User, { foreignKey: 'giver_id', as: 'giver' });
Feedback.belongsTo(User, { foreignKey: 'receiver_id', as: 'receiver' });
User.hasMany(Feedback, { foreignKey: 'receiver_id', as: 'reviews_received' });
User.hasMany(Feedback, { foreignKey: 'giver_id', as: 'reviews_given' });

module.exports = { sequelize, User, Skill, SwapRequest, Feedback };
