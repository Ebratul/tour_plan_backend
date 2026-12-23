import { AppError } from '../../utils/AppError';
import { logger, logToDb } from '../../utils/logger';
import { SettingService } from '../setting/setting.service';

/**
 * Thin clients for the two Bangladeshi gateways. They never decide whether a payment is paid:
 * PaymentService does, and only after a server to server check (SSLCommerz validation API,
 * bKash execute or query).
 */

const TIMEOUT_MS = 30_000;
const setting = (key: string) => String(SettingService.getCached(key, '') ?? '').trim();
const flag = (key: string) => SettingService.getCached<boolean>(key, false) === true;
const taka = (amount: number) => amount.toFixed(2);

const fail = (gateway: string, message: string, context?: Record<string, unknown>): never => {
  logger.warn({ gateway, ...context }, message);
  logToDb({ level: 'ERROR', source: 'payment', message: `${gateway}: ${message}`, context });
  throw new AppError(502, `${gateway === 'BKASH' ? 'bKash' : 'SSLCommerz'} could not start the payment. Try again or pick another method.`, 'GATEWAY_ERROR');
};

const readJson = async (res: Response): Promise<Record<string, unknown>> => {
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { raw: text.slice(0, 300) };
  }
};

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v));

/* ------------------------------------------------------------------ SSLCommerz */

const sslHost = () => (flag('sslcommerz_sandbox') ? 'https://sandbox.sslcommerz.com' : 'https://securepay.sslcommerz.com');
const sslCreds = () => ({ store_id: setting('sslcommerz_store_id'), store_passwd: setting('sslcommerz_store_password') });

export interface SslInitInput {
  tranId: string;
  amount: number;
  productName: string;
  customer: { name: string; email: string; phone?: string | null };
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

export interface SslValidation {
  valid: boolean;
  tranId: string;
  amount: number;
  bankTranId: string;
  cardType: string;
  risky: boolean;
  reason?: string;
}

export const Sslcommerz = {
  configured: () => flag('sslcommerz_enabled') && !!sslCreds().store_id && !!sslCreds().store_passwd,

  async init(input: SslInitInput): Promise<{ url: string; sessionKey: string }> {
    const form = new FormData();
    const fields: Record<string, string> = {
      ...sslCreds(),
      total_amount: taka(input.amount),
      currency: 'BDT',
      tran_id: input.tranId,
      success_url: input.successUrl,
      fail_url: input.failUrl,
      cancel_url: input.cancelUrl,
      ipn_url: input.ipnUrl,
      cus_name: input.customer.name.slice(0, 50) || 'Traveller',
      cus_email: input.customer.email,
      cus_add1: 'Bangladesh',
      cus_city: 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: input.customer.phone || '01700000000',
      shipping_method: 'NO',
      num_of_item: '1',
      product_name: input.productName.slice(0, 250),
      product_category: 'Travel',
      product_profile: 'general',
    };
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    let body: Record<string, unknown>;
    try {
      const res = await fetch(`${sslHost()}/gwprocess/v4/api.php`, { method: 'POST', body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
      body = await readJson(res);
    } catch (err) {
      return fail('SSLCOMMERZ', 'session request failed', { tranId: input.tranId, error: (err as Error).message });
    }
    const url = str(body.GatewayPageURL);
    if (str(body.status).toUpperCase() !== 'SUCCESS' || !url.startsWith('https://')) {
      return fail('SSLCOMMERZ', `session refused: ${str(body.failedreason) || 'unknown reason'}`, { tranId: input.tranId });
    }
    return { url, sessionKey: str(body.sessionkey) };
  },

  /** Ask SSLCommerz whether val_id is a real, completed payment. Never trust the browser's POST. */
  async validate(valId: string): Promise<SslValidation> {
    const q = new URLSearchParams({ val_id: valId, ...sslCreds(), v: '1', format: 'json' });
    try {
      const res = await fetch(`${sslHost()}/validator/api/validationserverAPI.php?${q}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      const b = await readJson(res);
      const status = str(b.status).toUpperCase();
      const currency = str(b.currency_type || b.currency).toUpperCase();
      const amount = Number(currency === 'BDT' || !b.currency_amount ? b.amount : b.currency_amount);
      return {
        valid: (status === 'VALID' || status === 'VALIDATED') && (!currency || currency === 'BDT'),
        tranId: str(b.tran_id),
        amount: Number.isFinite(amount) ? amount : 0,
        bankTranId: str(b.bank_tran_id),
        cardType: str(b.card_type),
        risky: str(b.risk_level) === '1',
        reason: status === 'VALID' || status === 'VALIDATED' ? undefined : status || 'not valid',
      };
    } catch (err) {
      logToDb({ level: 'ERROR', source: 'payment', message: 'SSLCOMMERZ: validation request failed', context: { error: (err as Error).message } });
      return { valid: false, tranId: '', amount: 0, bankTranId: '', cardType: '', risky: false, reason: 'validation unreachable' };
    }
  },

  async refund(input: { bankTranId: string; amount: number; refId: string }): Promise<{ done: boolean; pending: boolean; ref: string; reason?: string }> {
    const q = new URLSearchParams({
      bank_tran_id: input.bankTranId,
      refund_amount: taka(input.amount),
      refund_remarks: 'Booking cancelled',
      refe_id: input.refId,
      ...sslCreds(),
      v: '1',
      format: 'json',
    });
    try {
      const res = await fetch(`${sslHost()}/validator/api/merchantTransIDvalidationAPI.php?${q}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      const b = await readJson(res);
      const status = str(b.status).toLowerCase();
      if (str(b.APIConnect).toUpperCase() === 'DONE' && status === 'success') return { done: true, pending: false, ref: str(b.refund_ref_id) };
      if (str(b.APIConnect).toUpperCase() === 'DONE' && status === 'processing') return { done: false, pending: true, ref: str(b.refund_ref_id) };
      return { done: false, pending: false, ref: '', reason: str(b.errorReason) || status || 'refund refused' };
    } catch (err) {
      return { done: false, pending: false, ref: '', reason: (err as Error).message };
    }
  },
};

/* ------------------------------------------------------------------ bKash */

const bkBase = () => setting('bkash_base_url').replace(/\/+$/, '');
const bkCreds = () => ({ username: setting('bkash_username'), password: setting('bkash_password'), appKey: setting('bkash_app_key'), appSecret: setting('bkash_app_secret') });

// bKash allows only two grant calls an hour: keep the token in memory and refresh it before it expires.
let token: { key: string; idToken: string; refreshToken: string; expiresAt: number } | null = null;

const grant = async (): Promise<string> => {
  const c = bkCreds();
  const key = `${bkBase()}|${c.username}|${c.appKey}`;
  if (token && token.key === key && token.expiresAt > Date.now()) return token.idToken;
  const refreshing = token && token.key === key && token.refreshToken;
  const path = refreshing ? '/auth/refresh-token' : '/auth/grant-token';
  const body: Record<string, string> = { app_key: c.appKey, app_secret: c.appSecret };
  if (refreshing && token) body.refresh_token = token.refreshToken;
  let b: Record<string, unknown>;
  try {
    const res = await fetch(`${bkBase()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', username: c.username, password: c.password },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    b = await readJson(res);
  } catch (err) {
    return fail('BKASH', 'token request failed', { error: (err as Error).message });
  }
  const idToken = str(b.id_token);
  if (!idToken) {
    if (refreshing) {
      token = null; // refresh token no longer accepted: grant a fresh one
      return grant();
    }
    return fail('BKASH', `token refused: ${str(b.statusMessage || b.errorMessageEn) || 'unknown reason'}`);
  }
  const ttl = Math.max(60, Number(b.expires_in) || 3600);
  token = { key, idToken, refreshToken: str(b.refresh_token), expiresAt: Date.now() + (ttl - 120) * 1000 };
  return idToken;
};

const bkPost = async (path: string, body: Record<string, string>): Promise<Record<string, unknown>> => {
  const idToken = await grant();
  const res = await fetch(`${bkBase()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: idToken, 'X-App-Key': bkCreds().appKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return readJson(res);
};

const bkError = (b: Record<string, unknown>) => str(b.errorMessageEn || b.statusMessage || b.errorMessage || b.raw) || 'unknown reason';

export interface BkashResult {
  completed: boolean;
  trxId: string;
  amount: number;
  invoice: string;
  reason?: string;
}

const toResult = (b: Record<string, unknown>): BkashResult => ({
  completed: str(b.transactionStatus) === 'Completed',
  trxId: str(b.trxId || b.trxID),
  amount: Number(b.amount) || 0,
  invoice: str(b.merchantInvoiceNumber || b.merchantInvoice),
  reason: str(b.transactionStatus) === 'Completed' ? undefined : bkError(b),
});

export const Bkash = {
  configured: () => {
    const c = bkCreds();
    return flag('bkash_enabled') && !!bkBase() && !!c.username && !!c.password && !!c.appKey && !!c.appSecret;
  },

  async create(input: { invoice: string; amount: number; payerReference: string; callbackUrl: string }): Promise<{ url: string; paymentId: string }> {
    let b: Record<string, unknown>;
    try {
      b = await bkPost('/payment/create', {
        payerReference: input.payerReference.replace(/[<>&]/g, '').slice(0, 255),
        callbackURL: input.callbackUrl,
        amount: taka(input.amount),
        currency: 'BDT',
        intent: 'sale',
        merchantInvoiceNumber: input.invoice,
      });
    } catch (err) {
      if (err instanceof AppError) throw err;
      return fail('BKASH', 'create request failed', { invoice: input.invoice, error: (err as Error).message });
    }
    const paymentId = str(b.paymentId || b.paymentID);
    const url = str(b.bkashURL || b.bKashURL);
    if (!paymentId || !url.startsWith('https://')) return fail('BKASH', `create refused: ${bkError(b)}`, { invoice: input.invoice });
    return { url, paymentId };
  },

  /** Finish the payment after the traveller approves it. Falls back to a status query when execute fails or times out. */
  async execute(paymentId: string): Promise<BkashResult> {
    try {
      const r = toResult(await bkPost('/payment/execute', { paymentId }));
      if (r.completed) return r;
    } catch (err) {
      if (err instanceof AppError) return { completed: false, trxId: '', amount: 0, invoice: '', reason: err.message };
      logger.warn({ paymentId, err }, 'bKash execute failed, querying');
    }
    return Bkash.query(paymentId);
  },

  async query(paymentId: string): Promise<BkashResult> {
    try {
      return toResult(await bkPost('/query/payment', { paymentId }));
    } catch (err) {
      return { completed: false, trxId: '', amount: 0, invoice: '', reason: (err as Error).message };
    }
  },

  async refund(input: { paymentId: string; trxId: string; amount: number; sku: string }): Promise<{ done: boolean; ref: string; reason?: string }> {
    try {
      const b = await bkPost('/refund/payment/transaction', {
        paymentId: input.paymentId,
        trxId: input.trxId,
        refundAmount: taka(input.amount),
        sku: input.sku.slice(0, 255),
        reason: 'Booking cancelled',
      });
      if (str(b.refundTransactionStatus || b.transactionStatus) === 'Completed') return { done: true, ref: str(b.refundTrxId || b.refundTrxID) };
      return { done: false, ref: '', reason: bkError(b) };
    } catch (err) {
      return { done: false, ref: '', reason: (err as Error).message };
    }
  },

  /** For tests: forget the cached token. */
  resetToken: () => {
    token = null;
  },
};
