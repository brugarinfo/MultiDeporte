import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../../../shared/security/auth-cookies.js';
import {
  getAuthenticatedUserId,
  requireAuth,
} from '../../../shared/security/auth-guard.js';
import type { ForgotPasswordUseCase } from '../application/forgot-password.use-case.js';
import type { GetCurrentUserUseCase } from '../application/get-current-user.use-case.js';
import type { LoginUseCase } from '../application/login.use-case.js';
import type { LogoutUseCase } from '../application/logout.use-case.js';
import type { OAuthLoginUseCase } from '../application/oauth-login.use-case.js';
import type { RefreshTokenUseCase } from '../application/refresh-token.use-case.js';
import type { RegisterUseCase } from '../application/register.use-case.js';
import type { ResetPasswordUseCase } from '../application/reset-password.use-case.js';
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  oauthExchangeBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
} from './auth.schemas.js';

export interface AuthRoutesDeps {
  registerUseCase: RegisterUseCase;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
  getCurrentUserUseCase: GetCurrentUserUseCase;
  forgotPasswordUseCase: ForgotPasswordUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  oauthLoginUseCase: OAuthLoginUseCase;
}

export function registerAuthRoutes(
  fastify: FastifyInstance,
  deps: AuthRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/register',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: registerBodySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.registerUseCase.execute(request.body);
      setAuthCookies(reply, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      return reply.status(201).send({
        message: 'Cuenta creada correctamente.',
        data: { user: result.user },
      });
    },
  );

  app.post(
    '/login',
    {
      config: {
        rateLimit: {
          max: 15,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: loginBodySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.loginUseCase.execute(request.body);
      setAuthCookies(reply, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      return reply.status(200).send({
        message: 'Inicio de sesión exitoso.',
        data: { user: result.user },
      });
    },
  );

  app.post(
    '/refresh',
    {
      config: {
        rateLimit: {
          max: 30,
          timeWindow: '15 minutes',
        },
      },
    },
    async (request, reply) => {
      try {
        const rawRefreshToken = request.cookies[REFRESH_COOKIE_NAME];
        const result = await deps.refreshTokenUseCase.execute(rawRefreshToken);

        setAuthCookies(reply, {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        });

        return reply.status(200).send({
          message: 'Sesión renovada correctamente.',
          data: { user: result.user },
        });
      } catch (error) {
        clearAuthCookies(reply);
        throw error;
      }
    },
  );

  app.post('/logout', async (request, reply) => {
    const rawRefreshToken = request.cookies[REFRESH_COOKIE_NAME];
    await deps.logoutUseCase.execute(rawRefreshToken);
    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'Sesión cerrada correctamente.',
    });
  });

  app.get(
    '/me',
    {
      preHandler: [requireAuth],
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const user = await deps.getCurrentUserUseCase.execute(userId);
      return { data: { user } };
    },
  );

  // Solicitar enlace de recuperación de contraseña (rate-limit estricto + anti-enumeración)
  app.post(
    '/forgot-password',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: forgotPasswordBodySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.forgotPasswordUseCase.execute(request.body.email);
      return reply.status(200).send({
        message:
          'Si el correo electrónico está registrado, recibirás un enlace para restablecer tu contraseña.',
        ...(result.devResetUrl ? { data: { devResetUrl: result.devResetUrl } } : {}),
      });
    },
  );

  // Restablecer contraseña con token de un solo uso y revocar sesiones anteriores
  app.post(
    '/reset-password',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: resetPasswordBodySchema,
      },
    },
    async (request, reply) => {
      await deps.resetPasswordUseCase.execute(request.body);
      clearAuthCookies(reply);
      return reply.status(200).send({
        message:
          'Contraseña actualizada correctamente. Ya puedes iniciar sesión con tu nueva clave.',
      });
    },
  );

  // Estado de proveedores SSO (Google / Apple) configurados en Supabase Auth
  app.get('/oauth/providers', async () => {
    const providers = await deps.oauthLoginUseCase.getProvidersStatus();
    return { data: providers };
  });

  // Intercambio seguro de token OAuth (Google / Apple via Supabase) por cookies HttpOnly persistentes
  app.post(
    '/oauth/exchange',
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: oauthExchangeBodySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.oauthLoginUseCase.execute(
        request.body.accessToken,
      );
      setAuthCookies(reply, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      return reply.status(200).send({
        message: 'Inicio de sesión con cuenta externa exitoso.',
        data: { user: result.user },
      });
    },
  );
}
