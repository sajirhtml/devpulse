import type { Request, Response } from 'express';
import pool from '../../config/database';
import type { AuthenticatedRequest } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendError, sendSuccess } from '../../utils/response';
import {
  ISSUE_STATUSES,
  ISSUE_TYPES,
  parseId,
  validateCreateIssueInput,
  validateUpdateIssueInput,
} from '../../utils/validation';

interface IssueRow {
  id: number;
  title: string;
  description: string;
  type: string;
  status: string;
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}

interface IssueWithReporterRow extends IssueRow {
  reporter_name: string | null;
  reporter_role: string | null;
}

const issueShape = (row: IssueRow) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  type: row.type,
  status: row.status,
  reporter_id: row.reporter_id,
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const issueWithReporterShape = (row: IssueWithReporterRow) => ({
  ...issueShape(row),
  reporter:
    row.reporter_name === null ? null : { id: row.reporter_id, name: row.reporter_name, role: row.reporter_role },
});

// One query with a JOIN instead of one extra user lookup per issue (avoids the N+1 problem).
const SELECT_ISSUES_WITH_REPORTER = `
  SELECT i.*, u.name AS reporter_name, u.role AS reporter_role
  FROM issues i
  LEFT JOIN users u ON u.id = i.reporter_id`;

const UPDATABLE_FIELDS = ['title', 'description', 'type', 'status'] as const;

export const createIssue = asyncHandler<AuthenticatedRequest>(async (req, res) => {
  const validation = validateCreateIssueInput(req.body);
  if (!validation.isValid) {
    return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
  }

  const { title, description, type } = req.body;
  const result = await pool.query<IssueRow>(
    'INSERT INTO issues (title, description, type, status, reporter_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [title, description, type, 'open', req.user?.id],
  );

  return sendSuccess(res, 201, 'Issue created successfully', issueShape(result.rows[0]));
});

export const getIssues = asyncHandler(async (req: Request, res: Response) => {
  const { sort = 'newest', type, status } = req.query;

  if (sort !== 'newest' && sort !== 'oldest') {
    return sendError(res, 400, 'sort must be newest or oldest');
  }
  if (type !== undefined && !ISSUE_TYPES.includes(type as never)) {
    return sendError(res, 400, `type must be one of: ${ISSUE_TYPES.join(', ')}`);
  }
  if (status !== undefined && !ISSUE_STATUSES.includes(status as never)) {
    return sendError(res, 400, `status must be one of: ${ISSUE_STATUSES.join(', ')}`);
  }

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (type) {
    params.push(type);
    conditions.push(`i.type = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`i.status = $${params.length}`);
  }

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  const order = sort === 'oldest' ? 'ASC' : 'DESC';
  const result = await pool.query<IssueWithReporterRow>(
    `${SELECT_ISSUES_WITH_REPORTER}${where} ORDER BY i.created_at ${order}`,
    params,
  );

  return sendSuccess(res, 200, 'Issues fetched successfully', result.rows.map(issueWithReporterShape));
});

export const getIssueById = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendError(res, 400, 'Issue id must be a positive integer');
  }

  const result = await pool.query<IssueWithReporterRow>(`${SELECT_ISSUES_WITH_REPORTER} WHERE i.id = $1`, [id]);
  if (result.rows.length === 0) {
    return sendError(res, 404, 'Issue not found');
  }

  return sendSuccess(res, 200, 'Issue fetched successfully', issueWithReporterShape(result.rows[0]));
});

export const updateIssue = asyncHandler<AuthenticatedRequest>(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return sendError(res, 400, 'Issue id must be a positive integer');
  }

  const validation = validateUpdateIssueInput(req.body);
  if (!validation.isValid) {
    return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
  }

  const issueResult = await pool.query<IssueRow>('SELECT * FROM issues WHERE id = $1', [id]);
  if (issueResult.rows.length === 0) {
    return sendError(res, 404, 'Issue not found');
  }

  const issue = issueResult.rows[0];
  if (req.user?.role !== 'maintainer') {
    if (issue.reporter_id !== req.user?.id || issue.status !== 'open') {
      return sendError(res, 403, 'You are not allowed to update this issue');
    }
  }

  const assignments: string[] = [];
  const values: unknown[] = [];

  for (const field of UPDATABLE_FIELDS) {
    if (req.body?.[field] !== undefined) {
      values.push(req.body[field]);
      assignments.push(`${field} = $${values.length}`);
    }
  }

  if (assignments.length === 0) {
    return sendSuccess(res, 200, 'Issue updated successfully', issueShape(issue));
  }

  values.push(id);
  const updated = await pool.query<IssueRow>(
    `UPDATE issues SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${values.length} RETURNING *`,
    values,
  );

  return sendSuccess(res, 200, 'Issue updated successfully', issueShape(updated.rows[0]));
});

export const deleteIssue = asyncHandler<AuthenticatedRequest>(async (req, res) => {
  if (req.user?.role !== 'maintainer') {
    return sendError(res, 403, 'Only maintainers can delete issues');
  }

  const id = parseId(req.params.id);
  if (id === null) {
    return sendError(res, 400, 'Issue id must be a positive integer');
  }

  const result = await pool.query('DELETE FROM issues WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    return sendError(res, 404, 'Issue not found');
  }

  return sendSuccess(res, 200, 'Issue deleted successfully');
});
