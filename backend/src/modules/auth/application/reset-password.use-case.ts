import { AppError } from '../../../shared/errors/app-error.js';
import { hashTokenSha256 } from '../../../shared/security/jwt.js';
import { hashPassword } from '../../../shared/security/password.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';

export class ResetPasswordUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(input: {
    token: string;
    newPassword: string;
  }): Promise<void> {
    const tokenHash = hashTokenSha256(input.token.trim());
    const newPasswordHash = await hashPassword(input.newPassword);

    const updated =
      await this.authRepository.consumePasswordResetTokenAndUpdatePassword({
        tokenHash,
        newPasswordHash,
      });

    if (!updated) {
      throw AppError.badRequest(
        'El enlace de recuperación es inválido o ha expirado. Solicita uno nuevo.',
      );
    }
  }
}
