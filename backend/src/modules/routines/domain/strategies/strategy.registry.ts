import type { SportType } from '@prisma/client';
import { AquaticPullSportStrategy } from './aquatic-pull-sport.strategy.js';
import { CourtJumpSportStrategy } from './court-jump-sport.strategy.js';
import { EnduranceSportStrategy } from './endurance-sport.strategy.js';
import { FieldTeamSportStrategy } from './field-team-sport.strategy.js';
import { HybridCombatSportStrategy } from './hybrid-combat-sport.strategy.js';
import type { IRoutineGenerationStrategy } from './routine-strategy.interface.js';
import { StrengthGymStrategy } from './strength-gym.strategy.js';

/**
 * Registro desacoplado de estrategias por deporte.
 * Permite registrar nuevos deportes o conectar una estrategia basada en IA sin romper el módulo.
 */
export class RoutineStrategyRegistry {
  private readonly strategies = new Map<SportType, IRoutineGenerationStrategy>();
  private readonly fallbackStrategy: IRoutineGenerationStrategy;

  constructor() {
    const strengthStrategy = new StrengthGymStrategy();
    this.fallbackStrategy = strengthStrategy;

    const initialStrategies: IRoutineGenerationStrategy[] = [
      new EnduranceSportStrategy(),
      new FieldTeamSportStrategy(),
      new CourtJumpSportStrategy(),
      new HybridCombatSportStrategy(),
      new AquaticPullSportStrategy(),
      strengthStrategy,
    ];

    for (const strategy of initialStrategies) {
      this.register(strategy);
    }
  }

  public register(strategy: IRoutineGenerationStrategy): void {
    for (const sport of strategy.supportedSports) {
      this.strategies.set(sport, strategy);
    }
  }

  public resolve(sport: SportType): IRoutineGenerationStrategy {
    return this.strategies.get(sport) ?? this.fallbackStrategy;
  }
}
