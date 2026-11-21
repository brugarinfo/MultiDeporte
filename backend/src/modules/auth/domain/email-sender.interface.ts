export interface PasswordResetEmailPayload {
  to: string;
  userName: string;
  resetUrl: string;
  expiresInMinutes: number;
}

/**
 * Adapter Pattern para envío de correos (permite conectar Resend, SES o SMTP en producción).
 */
export interface IEmailSender {
  sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void>;
}
