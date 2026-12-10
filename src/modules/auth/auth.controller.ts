import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import pool from '../../config/database';
import { getJwtExpiry, getJwtSecret } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendError, sendSuccess } from '../../utils/response';
import { validateSignupInput } from '../../utils/validation';

const BCRYPT_ROUNDS = 10;

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body ?? {};
  const validation = validateSignupInput({ name, email, password, role });

  if (!validation.isValid) {
    return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
  }

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return sendError(res, 409, 'Email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const result = await pool.query(
    'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at, updated_at',
    [name, email, hashedPassword, role || 'contributor'],
  );

  return sendSuccess(res, 201, 'User registered successfully', result.rows[0]);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return sendError(res, 400, 'Email and password are required');
  }

  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) {
    return sendError(res, 401, 'Invalid email or password');
  }

  const user = result.rows[0];
  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return sendError(res, 401, 'Invalid email or password');
  }

  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, getJwtSecret(), {
    expiresIn: getJwtExpiry(),
  });

  const { password: _password, ...userWithoutPassword } = user;

  return sendSuccess(res, 200, 'Login successful', { token, user: userWithoutPassword });
});
