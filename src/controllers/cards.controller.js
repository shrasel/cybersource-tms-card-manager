const { VaultedCard } = require('../models');
const { CyberSourceService } = require('../services/cybersource.service');

const publicAttributes = ['id', 'cardBrand', 'last4', 'expirationMonth', 'expirationYear', 'createdAt', 'updatedAt'];
const addressFields = new Set(['firstName', 'lastName', 'company', 'address1', 'address2', 'locality', 'administrativeArea', 'postalCode', 'country', 'email', 'phoneNumber']);

function validateExpiration(month, year) {
  if (!/^(0[1-9]|1[0-2])$/.test(String(month)) || !/^\d{4}$/.test(String(year))) {
    throw Object.assign(new Error('expirationMonth must be MM and expirationYear must be YYYY.'), { status: 400 });
  }
}

function validateBillingAddress(address) {
  if (address === undefined) return;
  if (!address || typeof address !== 'object' || Array.isArray(address) || Object.keys(address).some((key) => !addressFields.has(key))) {
    throw Object.assign(new Error('billingAddress contains unsupported fields.'), { status: 400 });
  }
}

function controller({ cyberSource = new CyberSourceService() } = {}) {
  async function getCheckoutSession(req, res, next) {
    try { res.json({ captureContext: await cyberSource.createCaptureContext() }); } catch (error) { next(error); }
  }

  async function saveCard(req, res, next) {
    try {
      const { transientToken } = req.body || {};
      if (typeof transientToken !== 'string' || transientToken.length < 20) {
        return res.status(400).json({ error: 'transientToken is required.' });
      }
      const existing = await VaultedCard.findOne({ where: { studentId: req.user.studentId }, order: [['id', 'ASC']] });
      const tokenResult = await cyberSource.exchangeTransientToken({
        transientToken,
        existingCustomerId: existing && existing.cybsCustomerId,
        studentId: req.user.studentId
      });
      const card = await VaultedCard.create({ studentId: req.user.studentId, ...tokenResult });
      return res.status(201).json({ card: card.get({ plain: true, attributes: publicAttributes }) });
    } catch (error) { return next(error); }
  }

  async function listCards(req, res, next) {
    try {
      const cards = await VaultedCard.findAll({ where: { studentId: req.user.studentId }, attributes: publicAttributes, order: [['createdAt', 'DESC']] });
      res.json({ cards });
    } catch (error) { next(error); }
  }

  async function updateCard(req, res, next) {
    try {
      const { expirationMonth, expirationYear, billingAddress } = req.body || {};
      if (expirationMonth === undefined && expirationYear === undefined && billingAddress === undefined) {
        return res.status(400).json({ error: 'Supply expirationMonth, expirationYear, or billingAddress.' });
      }
      if (expirationMonth !== undefined || expirationYear !== undefined) validateExpiration(expirationMonth, expirationYear);
      validateBillingAddress(billingAddress);
      const card = await VaultedCard.findOne({ where: { id: req.params.cardId, studentId: req.user.studentId } });
      if (!card) return res.status(404).json({ error: 'Card not found.' });
      const patch = {
        ...(expirationMonth !== undefined ? { card: { expirationMonth: String(expirationMonth), expirationYear: String(expirationYear) } } : {}),
        ...(billingAddress !== undefined ? { billTo: billingAddress } : {})
      };
      await cyberSource.updateCustomerPaymentInstrument(card.cybsCustomerId, card.cybsPaymentInstrumentId, patch);
      await card.update({
        ...(expirationMonth !== undefined ? { expirationMonth: String(expirationMonth), expirationYear: String(expirationYear) } : {})
      });
      return res.json({ card: card.get({ plain: true, attributes: publicAttributes }) });
    } catch (error) { return next(error); }
  }

  async function deleteCard(req, res, next) {
    try {
      const card = await VaultedCard.findOne({ where: { id: req.params.cardId, studentId: req.user.studentId } });
      if (!card) return res.status(404).json({ error: 'Card not found.' });
      await cyberSource.deleteCustomerPaymentInstrument(card.cybsCustomerId, card.cybsPaymentInstrumentId);
      await card.destroy();
      return res.status(204).end();
    } catch (error) { return next(error); }
  }

  return { getCheckoutSession, saveCard, listCards, updateCard, deleteCard };
}

module.exports = { controller };
