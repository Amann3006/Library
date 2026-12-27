import { Router } from 'express';
import {
  createMember,
  deleteMember,
  getMemberById,
  getMembers,
  updateMember,
} from '../controllers/memberController.js';
import requireDatabase from '../middleware/dbCheck.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateBook.js';
import { validateCreateMember, validateUpdateMember } from '../middleware/validateMember.js';

const router = Router();

// Member directory requires authentication and librarian/admin role.
router.use(requireDatabase, authenticate, authorize('admin', 'librarian'));

router.route('/').get(getMembers).post(validateCreateMember, createMember);

router
  .route('/:id')
  .get(validateObjectId, getMemberById)
  .put(validateObjectId, validateUpdateMember, updateMember)
  .delete(authorize('admin'), validateObjectId, deleteMember);

export default router;
