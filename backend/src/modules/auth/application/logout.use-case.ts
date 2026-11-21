import { hashTokenSha256 } from '../../../shared/security/jwt.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';

export class LogoutUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = hashTokenSha256(rawRefreshToken);
    await this.authRepository.revokeRefreshToken(tokenHash);
  }
}
