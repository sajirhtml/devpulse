import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import pool from '../../config/database';
import { sendError, sendSuccess } from '../../utils/response';
import { validateSignupInput } from '../../utils/validation';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    const validation = validateSignupInput({ name, email, password, role });

    if (!validation.isValid) {
      return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at, updated_at',
      [name, email, hashedPassword, role || 'contributor']
    );

    return sendSuccess(res, 201, 'User registered successfully', result.rows[0]);
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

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

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      (process.env.JWT_SECRET || 'devpulse_secret') as jwt.Secret,
      { expiresIn: (process.env.JWT_EXPIRY || '7d') as jwt.SignOptions['expiresIn'] }
    );

    const { password: _password, ...userWithoutPassword } = user;

    return sendSuccess(res, 200, 'Login successful', { token, user: userWithoutPassword });
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};
