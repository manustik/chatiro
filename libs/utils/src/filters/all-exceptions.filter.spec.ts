import { HttpException, ArgumentsHost } from '@nestjs/common';
import { ZodError, ZodIssueCode } from 'zod';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockResponse: any;
  let mockHost: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockHost = {
      switchToHttp: () => ({
        getResponse: () => mockResponse,
        getRequest: () => ({}),
      }),
    } as any;
  });

  it('should handle ZodError as 400', () => {
    const error = new ZodError([
      {
        code: ZodIssueCode.invalid_type,
        expected: 'string',
        received: 'undefined',
        path: ['name'],
        message: 'Required',
      },
    ]);

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'Validation failed',
      errors: [{ path: 'name', message: 'Required' }],
    });
  });

  it('should handle HttpException with native status', () => {
    const error = new HttpException('Forbidden', 403);

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(403);
  });

  it('should handle HttpException with object response', () => {
    const error = new HttpException({ statusCode: 409, message: 'Conflict' }, 409);

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(409);
    expect(mockResponse.json).toHaveBeenCalledWith({ statusCode: 409, message: 'Conflict' });
  });

  it('should handle Prisma P2002 as 409', () => {
    const error = { code: 'P2002', meta: { target: ['email'] } };

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(409);
    expect(mockResponse.json).toHaveBeenCalledWith({
      statusCode: 409,
      message: 'Resource already exists',
      fields: ['email'],
    });
  });

  it('should handle Prisma P2025 as 404', () => {
    const error = { code: 'P2025' };

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
  });

  it('should handle unknown errors as 500', () => {
    filter.catch(new Error('boom'), mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
    });
  });
});
