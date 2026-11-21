import { AppError } from '../../../shared/errors/app-error.js';
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../../shared/security/jwt.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';
import type { AuthSessionResult } from './register.use-case.js';

export class RefreshTokenUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(rawRefreshToken: string | undefined): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw AppError.unauthorized('No se encontró un token de refresco válido.');
    }

    let payload;
    try {
      payload = await verifyRefreshToken(rawRefreshToken);
    } catch {
      throw AppError.unauthorized('La sesión ha expirado. Inicia sesión nuevamente.');
    }

    const tokenHash = hashTokenSha256(rawRefreshToken);
    const storedToken = await this.authRepository.findRefreshTokenByHash(tokenHash);

    if (!storedToken) {
      throw AppError.unauthorized('Sesión inválida. Inicia sesión nuevamente.');
    }

    // Detección de reutilización de refresh token revocado: invalida todas las sesiones
    if (storedToken.revokedAt !== null) {
      await this.authRepository.revokeAllUserRefreshTokens(storedToken.userId);
      throw AppError.unauthorized(
        'Se detectó un uso anómalo de la sesión. Por seguridad, inicia sesión nuevamente.',
      );
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      await this.authRepository.revokeRefreshToken(tokenHash);
      throw AppError.unauthorized('La sesión ha expirado. Inicia sesión nuevamente.');
    }

    const user = await this.authRepository.findUserWithProfileById(payload.sub);
    if (!user) {
      throw AppError.unauthorized('Usuario no encontrado.');
    }

    // Rotación segura: revocar el refresh token actual y emitir uno nuevo
    await this.authRepository.revokeRefreshToken(tokenHash);

    const [accessToken, newRefreshData] = await Promise.all([
      signAccessToken({ userId: user.id, email: user.email }),
      signRefreshToken({ userId: user.id, email: user.email }),
    ]);

    await this.authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: hashTokenSha256(newRefreshData.token),
      expiresAt: newRefreshData.expiresAt,
    });

    return {
      user,
      accessToken,
      refreshToken: newRefreshData.token,
    };
  }
}
