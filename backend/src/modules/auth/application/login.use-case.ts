import { AppError } from '../../../shared/errors/app-error.js';
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
} from '../../../shared/security/jwt.js';
import { verifyPassword } from '../../../shared/security/password.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';
import type { AuthSessionResult } from './register.use-case.js';

export interface LoginInput {
  email: string;
  password: string;
}

export class LoginUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(input: LoginInput): Promise<AuthSessionResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const userRecord = await this.authRepository.findUserByEmail(normalizedEmail);

    if (!userRecord) {
      throw AppError.unauthorized('Correo electrónico o contraseña incorrectos.');
    }

    const isPasswordValid = await verifyPassword(
      userRecord.passwordHash,
      input.password,
    );

    if (!isPasswordValid) {
      throw AppError.unauthorized('Correo electrónico o contraseña incorrectos.');
    }

    const userWithProfile = await this.authRepository.findUserWithProfileById(
      userRecord.id,
    );

    if (!userWithProfile) {
      throw AppError.unauthorized('No se pudo cargar la cuenta de usuario.');
    }

    const [accessToken, refreshData] = await Promise.all([
      signAccessToken({ userId: userRecord.id, email: userRecord.email }),
      signRefreshToken({ userId: userRecord.id, email: userRecord.email }),
    ]);

    await this.authRepository.createRefreshToken({
      userId: userRecord.id,
      tokenHash: hashTokenSha256(refreshData.token),
      expiresAt: refreshData.expiresAt,
    });

    return {
      user: userWithProfile,
      accessToken,
      refreshToken: refreshData.token,
    };
  }
}
