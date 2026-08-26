const CyberSource = require('cybersource-rest-client');
const { cyberSourceConfig, targetOrigins } = require('../config');

function sdkCall(invoke) {
  return new Promise((resolve, reject) => {
    invoke((error, data, response) => error ? reject(Object.assign(error, { cybsResponse: response })) : resolve(data));
  });
}

function safeCardData(paymentResponse) {
  const card = paymentResponse.paymentInformation && paymentResponse.paymentInformation.card;
  // CyberSource returns a masked account value here. We retain only the last four.
  const maskedNumber = card && card.number;
  const last4 = typeof maskedNumber === 'string' && /\d{4}$/.test(maskedNumber)
    ? maskedNumber.slice(-4) : undefined;
  return {
    cardBrand: card && (card.type || card.brand),
    last4,
    expirationMonth: card && (card.expirationMonth || card.expirationMonth === 0 ? String(card.expirationMonth).padStart(2, '0') : undefined),
    expirationYear: card && card.expirationYear ? String(card.expirationYear) : undefined
  };
}

class CyberSourceService {
  constructor(config = cyberSourceConfig()) {
    this.config = config;
    this.unifiedCheckout = new CyberSource.UnifiedCheckoutV1CaptureContextApi(config);
    this.payments = new CyberSource.PaymentsApi(config);
    this.customerPaymentInstruments = new CyberSource.CustomerPaymentInstrumentApi(config);
  }

  async createCaptureContext() {
    if (!targetOrigins.length) throw new Error('CHECKOUT_TARGET_ORIGINS must contain at least one origin.');
    const request = {
      targetOrigins,
      country: 'US',
      locale: 'en_US',
      allowedPaymentTypes: ['PANENTRY'],
      captureMandate: { billingType: 'FULL', requestSaveCredentials: true },
      // Required integration action: Unified Checkout returns a transient token;
      // the server then creates permanent TMS tokens through /pts/v2/payments.
      action: 'PAYMENT_AND_TOKEN_CREATE',
      transientTokenResponseOptions: { includeCardPrefix: false }
    };
    return sdkCall((callback) => this.unifiedCheckout.generateUnifiedCheckoutV1CaptureContext(request, callback));
  }

  async exchangeTransientToken({ transientToken, existingCustomerId, studentId }) {
    const actionTokenTypes = existingCustomerId ? ['paymentInstrument'] : ['customer', 'paymentInstrument'];
    const request = CyberSource.CreatePaymentRequest.constructFromObject({
      clientReferenceInformation: { code: `student-card-${studentId}` },
      processingInformation: { actionList: ['TOKEN_CREATE'], actionTokenTypes },
      tokenInformation: { transientTokenJwt: transientToken },
      ...(existingCustomerId ? { paymentInformation: { customer: { customerId: existingCustomerId } } } : {})
    });
    const response = await sdkCall((callback) => this.payments.createPayment(request, callback));
    const customerId = (response.tokenInformation && response.tokenInformation.customer && response.tokenInformation.customer.id) || existingCustomerId;
    const paymentInstrumentId = response.tokenInformation && response.tokenInformation.paymentInstrument && response.tokenInformation.paymentInstrument.id;
    const display = safeCardData(response);
    if (!customerId || !paymentInstrumentId || !display.cardBrand || !display.last4 || !display.expirationMonth || !display.expirationYear) {
      throw new Error('CyberSource response did not contain the required permanent tokens and safe card display data.');
    }
    return { customerId, paymentInstrumentId, ...display };
  }

  updateCustomerPaymentInstrument(customerId, paymentInstrumentId, patch) {
    const request = CyberSource.PatchCustomerPaymentInstrumentRequest.constructFromObject(patch);
    return sdkCall((callback) => this.customerPaymentInstruments.patchCustomersPaymentInstrument(customerId, paymentInstrumentId, request, {}, callback));
  }

  deleteCustomerPaymentInstrument(customerId, paymentInstrumentId) {
    return sdkCall((callback) => this.customerPaymentInstruments.deleteCustomerPaymentInstrument(customerId, paymentInstrumentId, {}, callback));
  }
}

module.exports = { CyberSourceService, safeCardData };
