import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import pool from '../config/database';
import { sendError } from '../utils/response';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

export const authenticateToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization;

  if (!token) {
    return sendError(res, 401, 'Authentication token is required');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devpulse_secret') as any;
    const userResult = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [decoded.id]);

    if (userResult.rows.length === 0) {
      return sendError(res, 401, 'Invalid authentication token');
    }

    req.user = userResult.rows[0];
    next();
  } catch (error) {
    return sendError(res, 401, 'Invalid authentication token');
  }
};
