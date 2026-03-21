import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ZodError, type ZodIssue } from 'zod';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    // ZodError → 400
    if (exception instanceof ZodError) {
      return response.status(400).json({
        statusCode: 400,
        message: 'Validation failed',
        errors: (exception as ZodError).errors.map((e: ZodIssue) => ({
          path: e.path.join('.'),
          message: e.message,
        })),
      });
    }

    // HttpException → native status
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exResponse = exception.getResponse();
      return response.status(status).json(
        typeof exResponse === 'string'
          ? { statusCode: status, message: exResponse }
          : exResponse,
      );
    }

    // Prisma errors
    if (exception && typeof exception === 'object' && 'code' in exception) {
      const prismaError = exception as { code: string; meta?: any };
      if (prismaError.code === 'P2002') {
        return response.status(409).json({
          statusCode: 409,
          message: 'Resource already exists',
          fields: prismaError.meta?.target,
        });
      }
      if (prismaError.code === 'P2025') {
        return response.status(404).json({
          statusCode: 404,
          message: 'Resource not found',
        });
      }
    }

    // Unknown → 500
    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );
    return response.status(500).json({
      statusCode: 500,
      message: 'Internal server error',
    });
  }
}
