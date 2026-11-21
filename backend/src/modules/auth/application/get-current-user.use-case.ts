import { AppError } from '../../../shared/errors/app-error.js';
import type {
  IAuthRepository,
  PublicUserWithProfile,
} from '../domain/auth.repository.interface.js';

export class GetCurrentUserUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  public async execute(userId: string): Promise<PublicUserWithProfile> {
    const user = await this.authRepository.findUserWithProfileById(userId);
    if (!user) {
      throw AppError.unauthorized('Sesión inválida o usuario inexistente.');
    }
    return user;
  }
}
