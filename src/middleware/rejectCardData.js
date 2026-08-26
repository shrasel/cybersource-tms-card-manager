const prohibited = new Set(['pan', 'cardnumber', 'number', 'cvv', 'cvc', 'securitycode']);

function containsCardData(value) {
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, nested]) => prohibited.has(key.toLowerCase()) || containsCardData(nested));
}

function rejectCardData(req, res, next) {
  if (containsCardData(req.body)) {
    return res.status(400).json({ error: 'Raw card data must be submitted only through CyberSource Unified Checkout.' });
  }
  return next();
}

module.exports = { rejectCardData };
