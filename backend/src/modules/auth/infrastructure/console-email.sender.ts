import type {
  IEmailSender,
  PasswordResetEmailPayload,
} from '../domain/email-sender.interface.js';

export class ConsoleEmailSender implements IEmailSender {
  public async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<void> {
    console.info(
      [
        '====================================================',
        `📧 [DEV EMAIL] Recuperación de contraseña para ${payload.to}`,
        `Hola ${payload.userName}, usa este enlace (vence en ${payload.expiresInMinutes} min):`,
        payload.resetUrl,
        '====================================================',
      ].join('\n'),
    );
  }
}
