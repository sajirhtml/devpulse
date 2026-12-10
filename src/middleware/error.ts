import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/response';

const PG_UNIQUE_VIOLATION = '23505';

export const notFoundHandler = (req: Request, res: Response) =>
  sendError(res, 404, `Route ${req.method} ${req.originalUrl} not found`);

/**
 * Last-resort error handler. Details are logged on the server and never
 * sent to the client, so stack traces and SQL errors cannot leak.
 */
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return sendError(res, 400, 'Malformed JSON in request body');
  }

  if (typeof err === 'object' && err !== null && (err as { code?: string }).code === PG_UNIQUE_VIOLATION) {
    return sendError(res, 409, 'Resource already exists');
  }

  console.error(err);
  return sendError(res, 500, 'Internal server error');
};
