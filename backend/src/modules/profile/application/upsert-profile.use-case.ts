import type {
  IProfileRepository,
  SportProfileEntity,
  UpsertProfileInput,
} from '../domain/profile.repository.interface.js';

export class UpsertProfileUseCase {
  constructor(private readonly profileRepository: IProfileRepository) {}

  public async execute(
    userId: string,
    input: UpsertProfileInput,
  ): Promise<SportProfileEntity> {
    return this.profileRepository.upsertByUserId(userId, input);
  }
}
