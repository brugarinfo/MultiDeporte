import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  getAuthenticatedUserId,
  requireAuth,
} from '../../../shared/security/auth-guard.js';
import type { DeleteSetUseCase } from '../application/delete-set.use-case.js';
import type { FinishWorkoutUseCase } from '../application/finish-workout.use-case.js';
import type { GetActiveWorkoutUseCase } from '../application/get-active-workout.use-case.js';
import type { LogSetUseCase } from '../application/log-set.use-case.js';
import type { StartWorkoutUseCase } from '../application/start-workout.use-case.js';
import type { UpdateSetUseCase } from '../application/update-set.use-case.js';
import type {
  DeleteWorkoutUseCase,
  GetExerciseLastPerformanceUseCase,
  GetWorkoutDetailUseCase,
  ListWorkoutsUseCase,
} from '../application/workout-queries.use-case.js';
import {
  exerciseLastParamsSchema,
  finishWorkoutBodySchema,
  logSetBodySchema,
  sessionIdParamsSchema,
  sessionSetParamsSchema,
  startWorkoutBodySchema,
  updateSetBodySchema,
  workoutHistoryQuerySchema,
} from './workouts.schemas.js';

export interface WorkoutsRoutesDeps {
  startWorkoutUseCase: StartWorkoutUseCase;
  getActiveWorkoutUseCase: GetActiveWorkoutUseCase;
  logSetUseCase: LogSetUseCase;
  updateSetUseCase: UpdateSetUseCase;
  deleteSetUseCase: DeleteSetUseCase;
  finishWorkoutUseCase: FinishWorkoutUseCase;
  listWorkoutsUseCase: ListWorkoutsUseCase;
  deleteWorkoutUseCase: DeleteWorkoutUseCase;
  getWorkoutDetailUseCase: GetWorkoutDetailUseCase;
  getExerciseLastPerformanceUseCase: GetExerciseLastPerformanceUseCase;
}

export function registerWorkoutRoutes(
  fastify: FastifyInstance,
  deps: WorkoutsRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // Iniciar sesión de entrenamiento (desde una rutina o sesión libre)
  app.post(
    '/start',
    {
      preHandler: [requireAuth],
      schema: {
        body: startWorkoutBodySchema,
      },
    },
    async (request, reply) => {
      const userId = getAuthenticatedUserId(request);
      const session = await deps.startWorkoutUseCase.execute(
        userId,
        request.body ?? {},
      );
      return reply.status(201).send({
        message: 'Sesión de entrenamiento iniciada.',
        data: session,
      });
    },
  );

  // Obtener la sesión activa actual con referencia de la última vez por ejercicio
  app.get(
    '/active',
    {
      preHandler: [requireAuth],
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const session = await deps.getActiveWorkoutUseCase.execute(userId);
      return { data: session };
    },
  );

  // Historial de entrenamientos completados
  app.get(
    '/',
    {
      preHandler: [requireAuth],
      schema: {
        querystring: workoutHistoryQuerySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const history = await deps.listWorkoutsUseCase.execute({
        userId,
        page: request.query.page,
        limit: request.query.limit,
        month: request.query.month,
      });
      return {
        data: history.items,
        pagination: history.pagination,
      };
    },
  );

  // Referencia de la última vez que realizó un ejercicio puntual (útil al sumar ejercicios en vivo)
  app.get(
    '/exercises/:exerciseId/last',
    {
      preHandler: [requireAuth],
      schema: {
        params: exerciseLastParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const last = await deps.getExerciseLastPerformanceUseCase.execute(
        userId,
        request.params.exerciseId,
      );
      return { data: last };
    },
  );

  // Detalle de una sesión específica (verificación estricta anti-IDOR)
  app.get(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionIdParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const session = await deps.getWorkoutDetailUseCase.execute(
        request.params.id,
        userId,
      );
      return { data: session };
    },
  );

  // Registrar una serie en vivo con detección automática de PRs
  app.post(
    '/:id/sets',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionIdParamsSchema,
        body: logSetBodySchema,
      },
    },
    async (request, reply) => {
      const userId = getAuthenticatedUserId(request);
      const result = await deps.logSetUseCase.execute({
        sessionId: request.params.id,
        userId,
        ...request.body,
      });

      return reply.status(201).send({
        message:
          result.newRecords.length > 0
            ? '¡Serie registrada con nuevo récord personal (PR)!'
            : 'Serie registrada correctamente.',
        data: result,
      });
    },
  );

  // Editar una serie registrada
  app.put(
    '/:id/sets/:setId',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionSetParamsSchema,
        body: updateSetBodySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const result = await deps.updateSetUseCase.execute({
        sessionId: request.params.id,
        setId: request.params.setId,
        userId,
        ...request.body,
      });
      return {
        message: 'Serie actualizada correctamente.',
        data: result,
      };
    },
  );

  // Eliminar una serie registrada
  app.delete(
    '/:id/sets/:setId',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionSetParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const result = await deps.deleteSetUseCase.execute({
        sessionId: request.params.id,
        setId: request.params.setId,
        userId,
      });
      return {
        message: 'Serie eliminada.',
        data: result,
      };
    },
  );

  // Eliminar una sesión del historial (anti-IDOR + recálculo automático de PRs)
  app.delete(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionIdParamsSchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      await deps.deleteWorkoutUseCase.execute(request.params.id, userId);
      return {
        message: 'Entrenamiento eliminado del historial correctamente.',
      };
    },
  );

  // Finalizar o cancelar sesión
  app.post(
    '/:id/finish',
    {
      preHandler: [requireAuth],
      schema: {
        params: sessionIdParamsSchema,
        body: finishWorkoutBodySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const status = request.body?.status ?? 'COMPLETED';
      const session = await deps.finishWorkoutUseCase.execute({
        sessionId: request.params.id,
        userId,
        status,
        notes: request.body?.notes,
      });
      return {
        message:
          status === 'COMPLETED'
            ? '¡Entrenamiento finalizado y guardado!'
            : 'Entrenamiento cancelado.',
        data: session,
      };
    },
  );
}
