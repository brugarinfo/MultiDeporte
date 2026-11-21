import { AppError } from '../../../shared/errors/app-error.js';
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
} from '../../../shared/security/jwt.js';
import { hashPassword } from '../../../shared/security/password.js';
import type {
  IAuthRepository,
  PublicUserWithProfile,
} from '../domain/auth.repository.interface.js';

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

export interface AuthSessionResult {
  user: PublicUserWithProfile;
  accessToken: string;
  refreshToken: string;
}

export class RegisterUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(input: RegisterInput): Promise<AuthSessionResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.authRepository.findUserByEmail(normalizedEmail);

    if (existing) {
      throw AppError.conflict('Ya existe una cuenta registrada con este correo electrónico.');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.authRepository.createUserWithDefaultProfile({
      email: normalizedEmail,
      name: input.name.trim(),
      passwordHash,
    });

    const [accessToken, refreshData] = await Promise.all([
      signAccessToken({ userId: user.id, email: user.email }),
      signRefreshToken({ userId: user.id, email: user.email }),
    ]);

    await this.authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: hashTokenSha256(refreshData.token),
      expiresAt: refreshData.expiresAt,
    });

    return {
      user,
      accessToken,
      refreshToken: refreshData.token,
    };
  }
}
