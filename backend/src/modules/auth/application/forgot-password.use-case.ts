import crypto from 'node:crypto';
import { env } from '../../../config/env.js';
import { hashTokenSha256 } from '../../../shared/security/jwt.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';
import type { IEmailSender } from '../domain/email-sender.interface.js';

const RESET_TTL_MINUTES = 30;

export interface ForgotPasswordResult {
  /** Solo presente en desarrollo local sin SMTP configurado para facilitar pruebas */
  devResetUrl?: string;
}

export class ForgotPasswordUseCase {
  constructor(
    private readonly authRepository: IAuthRepository,
    private readonly emailSender: IEmailSender,
  ) {}

  public async execute(email: string): Promise<ForgotPasswordResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(normalizedEmail);

    // Anti-enumeración: no revelar si el correo existe o no
    if (!user) {
      return {};
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashTokenSha256(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);

    await this.authRepository.createPasswordResetToken({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const baseUrl = env.APP_PUBLIC_URL.replace(/\/+$/, '');
    const resetUrl = `${baseUrl}/restablecer-contrasena?token=${rawToken}`;

    await this.emailSender.sendPasswordResetEmail({
      to: user.email,
      userName: user.name,
      resetUrl,
      expiresInMinutes: RESET_TTL_MINUTES,
    });

    if (env.NODE_ENV === 'development') {
      return { devResetUrl: resetUrl };
    }

    return {};
  }
}
