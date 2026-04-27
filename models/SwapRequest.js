const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

class SwapRequest extends Model {}

SwapRequest.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    requester_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    requested_skill_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    offered_skill_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'completed'),
      allowNull: false,
      defaultValue: 'pending',
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    moderated_by_admin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    moderation_reason: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'SwapRequest',
    tableName: 'swap_requests',
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

module.exports = SwapRequest;
