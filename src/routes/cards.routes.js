const express = require('express');
const { controller } = require('../controllers/cards.controller');
const { requireStudent } = require('../middleware/requireStudent');

function createCardsRouter(dependencies) {
  const router = express.Router();
  const handlers = controller(dependencies);
  // The capture context is scoped to a signed-in student/front-end session.
  router.get('/checkout/session', requireStudent, handlers.getCheckoutSession);
  router.post('/students/cards', requireStudent, handlers.saveCard);
  router.get('/students/cards', requireStudent, handlers.listCards);
  router.patch('/students/cards/:cardId', requireStudent, handlers.updateCard);
  router.delete('/students/cards/:cardId', requireStudent, handlers.deleteCard);
  return router;
}

module.exports = { createCardsRouter };
