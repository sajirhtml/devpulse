import { Response } from 'express';
import pool from '../../config/database';
import { AuthenticatedRequest } from '../../middleware/auth';
import { sendError, sendSuccess } from '../../utils/response';
import { validateCreateIssueInput, validateUpdateIssueInput } from '../../utils/validation';

const issueShape = (row: any) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  type: row.type,
  status: row.status,
  reporter_id: row.reporter_id,
  created_at: row.created_at,
  updated_at: row.updated_at
});

export const createIssue = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validation = validateCreateIssueInput(req.body);
    if (!validation.isValid) {
      return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
    }

    const { title, description, type } = req.body;
    const result = await pool.query(
      'INSERT INTO issues (title, description, type, status, reporter_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, description, type, 'open', req.user?.id]
    );

    return sendSuccess(res, 201, 'Issue created successfully', issueShape(result.rows[0]));
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};

export const getIssues = async (req: any, res: Response) => {
  try {
    const { sort = 'newest', type, status } = req.query;
    let query = 'SELECT * FROM issues WHERE 1=1';
    const params: any[] = [];

    if (type) {
      params.push(type);
      query += ` AND type = $${params.length}`;
    }

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    if (sort === 'oldest') {
      query += ' ORDER BY created_at ASC';
    } else {
      query += ' ORDER BY created_at DESC';
    }

    const issuesResult = await pool.query(query, params);
    const responseData = await Promise.all(
      issuesResult.rows.map(async (issue: any) => {
        const reporterResult = await pool.query('SELECT id, name, role FROM users WHERE id = $1', [issue.reporter_id]);
        return {
          ...issueShape(issue),
          reporter: reporterResult.rows[0] || null
        };
      })
    );

    return sendSuccess(res, 200, 'Issues fetched successfully', responseData);
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};

export const getIssueById = async (req: any, res: Response) => {
  try {
    const issueResult = await pool.query('SELECT * FROM issues WHERE id = $1', [req.params.id]);
    if (issueResult.rows.length === 0) {
      return sendError(res, 404, 'Issue not found');
    }

    const reporterResult = await pool.query('SELECT id, name, role FROM users WHERE id = $1', [issueResult.rows[0].reporter_id]);
    const issue = {
      ...issueShape(issueResult.rows[0]),
      reporter: reporterResult.rows[0] || null
    };

    return sendSuccess(res, 200, 'Issue fetched successfully', issue);
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};

export const updateIssue = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validation = validateUpdateIssueInput(req.body);
    if (!validation.isValid) {
      return sendError(res, 400, 'Validation failed', validation.errors.join(', '));
    }

    const issueResult = await pool.query('SELECT * FROM issues WHERE id = $1', [req.params.id]);
    if (issueResult.rows.length === 0) {
      return sendError(res, 404, 'Issue not found');
    }

    const issue = issueResult.rows[0];
    if (req.user?.role !== 'maintainer') {
      if (issue.reporter_id !== req.user?.id || issue.status !== 'open') {
        return sendError(res, 403, 'You are not allowed to update this issue');
      }
    }

    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['title', 'description', 'type', 'status'];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        fields.push(`${field} = $${fields.length + 1}`);
        values.push(req.body[field]);
      }
    });

    if (fields.length === 0) {
      return sendSuccess(res, 200, 'Issue updated successfully', issueShape(issue));
    }

    values.push(req.params.id);
    const updatedIssue = await pool.query(
      `UPDATE issues SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );

    return sendSuccess(res, 200, 'Issue updated successfully', issueShape(updatedIssue.rows[0]));
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};

export const deleteIssue = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user?.role !== 'maintainer') {
      return sendError(res, 403, 'Only maintainers can delete issues');
    }

    const issueResult = await pool.query('SELECT * FROM issues WHERE id = $1', [req.params.id]);
    if (issueResult.rows.length === 0) {
      return sendError(res, 404, 'Issue not found');
    }

    await pool.query('DELETE FROM issues WHERE id = $1', [req.params.id]);
    return sendSuccess(res, 200, 'Issue deleted successfully');
  } catch (error: any) {
    console.error(error);
    return sendError(res, 500, 'An error occurred', error.message);
  }
};
