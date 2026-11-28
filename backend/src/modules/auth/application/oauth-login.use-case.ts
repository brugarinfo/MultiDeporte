import crypto from 'node:crypto';
import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
} from '../../../shared/security/jwt.js';
import { hashPassword } from '../../../shared/security/password.js';
import type { IAuthRepository } from '../domain/auth.repository.interface.js';
import type { AuthSessionResult } from './register.use-case.js';

interface SupabaseAuthUserResponse {
  id?: string;
  email?: string;
  email_confirmed_at?: string | null;
  user_metadata?: {
    full_name?: string;
    name?: string;
    preferred_username?: string;
  };
  app_metadata?: {
    provider?: string;
    providers?: string[];
  };
}

export interface OAuthProvidersStatus {
  supabaseUrl: string | null;
  google: boolean;
  apple: boolean;
}

let cachedProviders: { expiresAt: number; value: OAuthProvidersStatus } | null =
  null;

export class OAuthLoginUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  /**
   * Consulta en tiempo real qué proveedores OAuth (Google / Apple) están habilitados
   * en el proyecto Supabase configurado (con caché breve de 60s).
   */
  public async getProvidersStatus(): Promise<OAuthProvidersStatus> {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
      return { supabaseUrl: null, google: false, apple: false };
    }

    if (cachedProviders && cachedProviders.expiresAt > Date.now()) {
      return cachedProviders.value;
    }

    const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');
    try {
      const res = await fetch(`${baseUrl}/auth/v1/settings`, {
        headers: {
          apikey: env.SUPABASE_ANON_KEY,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return { supabaseUrl: baseUrl, google: false, apple: false };
      }

      const data = (await res.json()) as {
        external?: { google?: boolean; apple?: boolean };
      };

      const status: OAuthProvidersStatus = {
        supabaseUrl: baseUrl,
        google: Boolean(data.external?.google),
        apple: Boolean(data.external?.apple),
      };

      cachedProviders = {
        expiresAt: Date.now() + 60_000,
        value: status,
      };
      return status;
    } catch {
      return { supabaseUrl: baseUrl, google: false, apple: false };
    }
  }

  /**
   * Intercambia un access_token emitido por Supabase OAuth (Google o Apple)
   * verificándolo server-side contra Supabase Auth antes de emitir cookies HttpOnly locales.
   */
  public async execute(supabaseAccessToken: string): Promise<AuthSessionResult> {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
      throw AppError.badRequest(
        'El inicio de sesión con Google/Apple no está configurado en el servidor.',
      );
    }

    const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');

    let supaUser: SupabaseAuthUserResponse;
    try {
      const response = await fetch(`${baseUrl}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${supabaseAccessToken}`,
          apikey: env.SUPABASE_ANON_KEY,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        throw AppError.unauthorized(
          'No se pudo validar tu cuenta con el proveedor externo. Intenta nuevamente.',
        );
      }

      supaUser = (await response.json()) as SupabaseAuthUserResponse;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw AppError.unauthorized(
        'Error al verificar la autenticación externa. Intenta nuevamente.',
      );
    }

    const rawEmail = supaUser.email?.trim().toLowerCase();
    if (!rawEmail) {
      throw AppError.badRequest(
        'El proveedor no devolvió un correo electrónico asociado a tu cuenta.',
      );
    }

    const provider = supaUser.app_metadata?.provider ?? '';
    const isTrustedOAuth =
      provider === 'google' ||
      provider === 'apple' ||
      Boolean(supaUser.email_confirmed_at);

    if (!isTrustedOAuth) {
      throw AppError.unauthorized(
        'Tu correo electrónico aún no está verificado con el proveedor.',
      );
    }

    // Buscar usuario existente por correo o crear cuenta automáticamente
    let existing = await this.authRepository.findUserByEmail(rawEmail);
    let userWithProfile = existing
      ? await this.authRepository.findUserWithProfileById(existing.id)
      : null;

    if (!userWithProfile) {
      const fallbackName = rawEmail.split('@')[0]?.slice(0, 60) || 'Atleta';
      const rawName =
        supaUser.user_metadata?.full_name?.trim() ||
        supaUser.user_metadata?.name?.trim() ||
        supaUser.user_metadata?.preferred_username?.trim() ||
        fallbackName;

      // Contraseña aleatoria criptográfica (el usuario entra por OAuth o puede pedir reset si desea clave local)
      const randomSecret = crypto.randomBytes(36).toString('base64url');
      const passwordHash = await hashPassword(randomSecret);

      userWithProfile = await this.authRepository.createUserWithDefaultProfile({
        email: rawEmail,
        name: rawName.slice(0, 120),
        passwordHash,
      });
    }

    const [accessToken, refreshData] = await Promise.all([
      signAccessToken({
        userId: userWithProfile.id,
        email: userWithProfile.email,
      }),
      signRefreshToken({
        userId: userWithProfile.id,
        email: userWithProfile.email,
      }),
    ]);

    await this.authRepository.createRefreshToken({
      userId: userWithProfile.id,
      tokenHash: hashTokenSha256(refreshData.token),
      expiresAt: refreshData.expiresAt,
    });

    return {
      user: userWithProfile,
      accessToken,
      refreshToken: refreshData.token,
    };
  }
}
