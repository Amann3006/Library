import { Router } from 'express';
import { getBorrows, issueBook, returnBook } from '../controllers/borrowController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import requireDatabase from '../middleware/dbCheck.js';
import { validateObjectId } from '../middleware/validateBook.js';
import { validateIssueBook } from '../middleware/validateBorrow.js';

const router = Router();

// Borrowing workflows require an active DB connection and librarian/admin role.
router.use(requireDatabase, authenticate, authorize('admin', 'librarian'));

router.route('/').get(getBorrows).post(validateIssueBook, issueBook);
router.patch('/:id/return', validateObjectId, returnBook);

export default router;
