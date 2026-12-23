/** `/ai-thumbnails/billing/success?session_id=…&return=<path>`: back from Stripe Checkout for a plan. */
export { PaymentResult as default } from '../../../studio/billing/PaymentResult';
export { BILLING_MAX_POLLS, BILLING_POLL_INTERVAL_MS, planIsReady } from '../../../studio/billing/usePlanConfirmation';
