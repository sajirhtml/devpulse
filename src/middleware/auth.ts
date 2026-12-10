import type { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import pool from '../config/database';
import { getJwtSecret } from '../config/env';
import { sendError } from '../utils/response';

export type UserRole = 'contributor' | 'maintainer';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/** Accepts the standard `Bearer <token>` form, and a bare token for older clients. */
const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, value] = header.trim().split(/\s+/);
  if (value && scheme.toLowerCase() === 'bearer') return value;
  return value ? null : scheme;
};

export const authenticateToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    return sendError(res, 401, 'Authentication token is required');
  }

  let decoded: jwt.JwtPayload;
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload === 'string') throw new Error('Unexpected token payload');
    decoded = payload;
  } catch {
    return sendError(res, 401, 'Invalid authentication token');
  }

  try {
    const userResult = await pool.query<AuthUser>('SELECT id, name, email, role FROM users WHERE id = $1', [
      decoded.id,
    ]);

    if (userResult.rows.length === 0) {
      return sendError(res, 401, 'Invalid authentication token');
    }

    req.user = userResult.rows[0];
    next();
  } catch (error) {
    next(error);
  }
};
