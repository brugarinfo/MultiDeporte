import { AppError } from '../../../shared/errors/app-error.js';
import type {
  AnalyticsSummary,
  ExerciseProgressReport,
  IAnalyticsRepository,
  PersonalRecordItem,
} from '../domain/analytics.repository.interface.js';

export class GetAnalyticsSummaryUseCase {
  constructor(private readonly analyticsRepository: IAnalyticsRepository) {}

  public async execute(userId: string): Promise<AnalyticsSummary> {
    return this.analyticsRepository.getSummaryByUserId(userId);
  }
}

export class GetExerciseProgressUseCase {
  constructor(private readonly analyticsRepository: IAnalyticsRepository) {}

  public async execute(input: {
    userId: string;
    exerciseId: string;
    days?: number;
  }): Promise<ExerciseProgressReport> {
    const sinceDate = input.days
      ? new Date(Date.now() - input.days * 24 * 60 * 60 * 1000)
      : undefined;

    const report = await this.analyticsRepository.getExerciseProgressByUserId({
      userId: input.userId,
      exerciseId: input.exerciseId,
      sinceDate,
    });

    if (!report) {
      throw AppError.notFound('El ejercicio solicitado no existe.');
    }

    return report;
  }
}

export class GetPersonalRecordsUseCase {
  constructor(private readonly analyticsRepository: IAnalyticsRepository) {}

  public async execute(userId: string): Promise<PersonalRecordItem[]> {
    return this.analyticsRepository.getPersonalRecordsByUserId(userId);
  }
}
