import type {
  CreateRoutineInput,
  RoutineEntity,
  UpdateRoutineInput,
} from './routine.entity.js';

/**
 * Repository Pattern con control estricto anti-IDOR:
 * todas las operaciones reciben userId obligatorio.
 */
export interface IRoutineRepository {
  findAllByUserId(userId: string, includeArchived?: boolean): Promise<RoutineEntity[]>;
  findByIdAndUserId(id: string, userId: string): Promise<RoutineEntity | null>;
  create(userId: string, input: CreateRoutineInput): Promise<RoutineEntity>;
  createMany(userId: string, inputs: CreateRoutineInput[]): Promise<RoutineEntity[]>;
  updateByIdAndUserId(
    id: string,
    userId: string,
    input: UpdateRoutineInput,
  ): Promise<RoutineEntity | null>;
  deleteByIdAndUserId(id: string, userId: string): Promise<boolean>;
}
