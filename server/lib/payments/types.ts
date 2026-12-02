export interface CreateOrderInput {
  orderId: string;
  amountInr: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  returnUrl: string;
  notifyUrl: string;
}

export interface CreateOrderResult {
  providerOrderId: string;
  paymentSessionId: string;
  orderStatus: string;
}

export interface CreateSubscriptionInput {
  subscriptionId: string;
  planId: string;
  planName: string;
  amountInr: number;
  intervalType: 'MONTH' | 'YEAR';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  returnUrl: string;
}

export interface CreateSubscriptionResult {
  providerSubscriptionId: string;
  authLink: string;
  status: string;
}

export interface RefundInput {
  orderId: string;
  refundId: string;
  amountInr: number;
  note?: string;
}

export interface FetchPaymentResult {
  orderId: string;
  orderStatus: string;
  paymentId?: string;
  paymentMode?: string;
  amountInr?: number;
}

export interface VerifyWebhookInput {
  rawBody: string;
  signature: string;
  timestamp: string;
}

export interface PaymentProvider {
  readonly name: string;
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  createSubscription(input: CreateSubscriptionInput): Promise<CreateSubscriptionResult>;
  cancelSubscription(providerSubscriptionId: string): Promise<{ status: string }>;
  verifyWebhook(input: VerifyWebhookInput): boolean;
  refund(input: RefundInput): Promise<{ refundId: string; status: string }>;
  fetchPayment(orderId: string): Promise<FetchPaymentResult>;
}
