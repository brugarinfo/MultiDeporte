export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 400,
    code = 'BAD_REQUEST',
    details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(message, 400, 'BAD_REQUEST', details);
  }

  static unauthorized(message = 'No autorizado. Inicia sesión para continuar.'): AppError {
    return new AppError(message, 401, 'UNAUTHORIZED');
  }

  static forbidden(message = 'No tienes permiso para acceder a este recurso.'): AppError {
    return new AppError(message, 403, 'FORBIDDEN');
  }

  static notFound(message = 'El recurso solicitado no existe.'): AppError {
    return new AppError(message, 404, 'NOT_FOUND');
  }

  static conflict(message: string): AppError {
    return new AppError(message, 409, 'CONFLICT');
  }

  static tooManyRequests(message = 'Demasiadas solicitudes. Intenta nuevamente más tarde.'): AppError {
    return new AppError(message, 429, 'TOO_MANY_REQUESTS');
  }

  static badGateway(message = 'Error al comunicarse con el servicio externo.'): AppError {
    return new AppError(message, 502, 'BAD_GATEWAY');
  }
}
