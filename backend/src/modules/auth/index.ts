import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import { ForgotPasswordUseCase } from './application/forgot-password.use-case.js';
import { GetCurrentUserUseCase } from './application/get-current-user.use-case.js';
import { LoginUseCase } from './application/login.use-case.js';
import { LogoutUseCase } from './application/logout.use-case.js';
import { OAuthLoginUseCase } from './application/oauth-login.use-case.js';
import { RefreshTokenUseCase } from './application/refresh-token.use-case.js';
import { RegisterUseCase } from './application/register.use-case.js';
import { ResetPasswordUseCase } from './application/reset-password.use-case.js';
import { ConsoleEmailSender } from './infrastructure/console-email.sender.js';
import { PrismaAuthRepository } from './infrastructure/prisma-auth.repository.js';
import { registerAuthRoutes } from './presentation/auth.routes.js';

export async function authModule(fastify: FastifyInstance): Promise<void> {
  const authRepository = new PrismaAuthRepository(prisma);
  const emailSender = new ConsoleEmailSender();

  registerAuthRoutes(fastify, {
    registerUseCase: new RegisterUseCase(authRepository),
    loginUseCase: new LoginUseCase(authRepository),
    refreshTokenUseCase: new RefreshTokenUseCase(authRepository),
    logoutUseCase: new LogoutUseCase(authRepository),
    getCurrentUserUseCase: new GetCurrentUserUseCase(authRepository),
    forgotPasswordUseCase: new ForgotPasswordUseCase(authRepository, emailSender),
    resetPasswordUseCase: new ResetPasswordUseCase(authRepository),
    oauthLoginUseCase: new OAuthLoginUseCase(authRepository),
  });
}
