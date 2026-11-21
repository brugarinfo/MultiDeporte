import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  getAuthenticatedUserId,
  requireAuth,
} from '../../../shared/security/auth-guard.js';
import type { ApplySuggestedSplitUseCase } from '../application/apply-suggested-split.use-case.js';
import type { CreateRoutineUseCase } from '../application/create-routine.use-case.js';
import type { DeleteRoutineUseCase } from '../application/delete-routine.use-case.js';
import type { GenerateRoutineSuggestionUseCase } from '../application/generate-routine-suggestion.use-case.js';
import type { GetRoutineUseCase } from '../application/get-routine.use-case.js';
import type { ListRoutinesUseCase } from '../application/list-routines.use-case.js';
import type { UpdateRoutineUseCase } from '../application/update-routine.use-case.js';
import {
  applySuggestedSplitBodySchema,
  createRoutineBodySchema,
  generateRoutineBodySchema,
  listRoutinesQuerySchema,
  routineIdParamsSchema,
  updateRoutineBodySchema,
} from './routines.schemas.js';

export interface RoutinesRoutesDeps {
  generateRoutineSuggestionUseCase: GenerateRoutineSuggestionUseCase;
  applySuggestedSplitUseCase: ApplySuggestedSplitUseCase;
  createRoutineUseCase: CreateRoutineUseCase;
  listRoutinesUseCase: ListRoutinesUseCase;
  getRoutineUseCase: GetRoutineUseCase;
  updateRoutineUseCase: UpdateRoutineUseCase;
  deleteRoutineUseCase: DeleteRoutineUseCase;
}

export function registerRoutineRoutes(
  fastify: FastifyInstance,
  deps: RoutinesRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // Generar sugerencia personalizada según deporte, días, duración, objetivo y nivel
  app.post(
    '/generate',
    {
      preHandler: [requireAuth],
      schema: {
        body: generateRoutineBodySchema,
      },
    },
    async (request, reply) => {
      const userId = getAuthenticatedUserId(request);
      const result = await deps.generateRoutineSuggestionUseCase.execute(
        userId,
        request.body ?? {},
      );

      return reply.status(result.savedRoutines ? 201 : 200).send({
        message: result.savedRoutines
          ? 'Plan semanal generado y guardado en tus rutinas.'
          : 'Sugerencia de plan semanal generada correctamente.',
        data: result,
      });
    },
  );

  // Guardar un split sugerido (tal cual o editado antes de aceptar)
  app.post(
    '/apply-suggestion',
    {
      preHandler: [requireAuth],
      schema: {
        body: applySuggestedSplitBodySchema,
      },
    },
    async (request, reply) => {
      const userId = getAuthenticatedUserId(request);
      const routines = await deps.applySuggestedSplitUseCase.execute(
        userId,
        request.body,
      );

      return reply.status(201).send({
        message: `Se guardaron ${routines.length} rutinas en tu plan semanal.`,
        data: routines,
      });
    },
  );

  // Listar rutinas del usuario autenticado
  app.get(
    '/',
    {
      preHandler: [requireAuth],
      schema: {
        querystring: listRoutinesQuerySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const routines = await deps.listRoutinesUseCase.execute(
        userId,
        request.query.includeArchived,
      );
      return { data: routines };
    },
  );

  // Detalle de una rutina (verificación estricta anti-IDOR)
  app.get(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: routineIdParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const routine = await deps.getRoutineUseCase.execute(
        request.params.id,
        userId,
      );
      return { data: routine };
    },
  );

  // Crear rutina personalizada desde cero
  app.post(
    '/',
    {
      preHandler: [requireAuth],
      schema: {
        body: createRoutineBodySchema,
      },
    },
    async (request, reply) => {
      const userId = getAuthenticatedUserId(request);
      const routine = await deps.createRoutineUseCase.execute(
        userId,
        request.body,
      );
      return reply.status(201).send({
        message: 'Rutina creada correctamente.',
        data: routine,
      });
    },
  );

  // Editar rutina existente (cambiar ejercicios, reordenar, series/reps/descansos)
  app.put(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: routineIdParamsSchema,
        body: updateRoutineBodySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const routine = await deps.updateRoutineUseCase.execute(
        request.params.id,
        userId,
        request.body,
      );
      return {
        message: 'Rutina actualizada correctamente.',
        data: routine,
      };
    },
  );

  // Eliminar rutina del usuario autenticado
  app.delete(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: routineIdParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      await deps.deleteRoutineUseCase.execute(request.params.id, userId);
      return {
        message: 'Rutina eliminada correctamente.',
      };
    },
  );
}
