// TypeScript declarations for Stripe integration
declare global {
  interface Window {
    Stripe?: {
      (publishableKey: string, options?: any): StripeInstance;
      version?: string;
    };
  }
}

export interface StripeInstance {
  elements(options?: any): StripeElements;
  confirmPayment(options: {
    elements: StripeElements;
    confirmParams?: {
      return_url?: string;
    };
    redirect?: 'if_required' | 'always';
  }): Promise<{
    error?: StripeError;
    paymentIntent?: any;
  }>;
  confirmSetup(options: {
    elements: StripeElements;
    confirmParams?: {
      return_url?: string;
    };
    redirect?: 'if_required' | 'always';
  }): Promise<{
    error?: StripeError;
    setupIntent?: any;
  }>;
  redirectToCheckout(options: {
    sessionId: string;
  }): Promise<{ error?: StripeError }>;
  version?: string;
}

export interface StripeElements {
  create(type: 'payment', options?: any): StripeElement;
  create(type: 'card', options?: any): StripeElement;
  submit(): Promise<void>;
}

export interface StripeElement {
  mount(domElement: string | HTMLElement): void;
  unmount(): void;
  destroy(): void;
  on(event: string, handler: (event: any) => void): void;
  off(event: string, handler?: (event: any) => void): void;
}

export interface StripeError {
  type: string;
  code?: string;
  message: string;
  decline_code?: string;
  param?: string;
}

export {};