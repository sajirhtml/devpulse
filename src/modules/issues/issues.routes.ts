import { Router } from 'express';
import { createIssue, deleteIssue, getIssueById, getIssues, updateIssue } from './issues.controller';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.get('/', getIssues);
router.get('/:id', getIssueById);
router.post('/', authenticateToken, createIssue);
router.patch('/:id', authenticateToken, updateIssue);
router.delete('/:id', authenticateToken, deleteIssue);

export default router;
