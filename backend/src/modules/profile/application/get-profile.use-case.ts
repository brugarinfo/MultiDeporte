import { AppError } from '../../../shared/errors/app-error.js';
import type {
  IProfileRepository,
  SportProfileEntity,
} from '../domain/profile.repository.interface.js';

export class GetProfileUseCase {
  constructor(private readonly profileRepository: IProfileRepository) {}

  public async execute(userId: string): Promise<SportProfileEntity> {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) {
      throw AppError.notFound('Perfil deportivo no encontrado.');
    }
    return profile;
  }
}
