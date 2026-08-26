const path = require('node:path');
const { Sequelize, DataTypes } = require('sequelize');
const { databasePath } = require('../config');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.resolve(databasePath),
  logging: false
});

const VaultedCard = sequelize.define('VaultedCard', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.STRING, allowNull: false },
  cybsCustomerId: { type: DataTypes.STRING, allowNull: false },
  cybsPaymentInstrumentId: { type: DataTypes.STRING, allowNull: false, unique: true },
  cardBrand: { type: DataTypes.STRING, allowNull: false },
  last4: { type: DataTypes.STRING(4), allowNull: false },
  expirationMonth: { type: DataTypes.STRING(2), allowNull: false },
  expirationYear: { type: DataTypes.STRING(4), allowNull: false }
}, {
  indexes: [{ fields: ['studentId'] }]
});

async function initDatabase() {
  await sequelize.sync();
}

module.exports = { sequelize, VaultedCard, initDatabase };
