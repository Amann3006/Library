import { Router } from 'express';
import {
  createMember,
  deleteMember,
  getMemberById,
  getMembers,
  updateMember,
} from '../controllers/memberController.js';
import requireDatabase from '../middleware/dbCheck.js';
import { validateObjectId } from '../middleware/validateBook.js';
import { validateCreateMember, validateUpdateMember } from '../middleware/validateMember.js';

const router = Router();

// All member routes require an active MongoDB connection.
router.use(requireDatabase);

router.route('/').get(getMembers).post(validateCreateMember, createMember);

router
  .route('/:id')
  .get(validateObjectId, getMemberById)
  .put(validateObjectId, validateUpdateMember, updateMember)
  .delete(validateObjectId, deleteMember);

export default router;
