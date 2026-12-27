import { Router } from 'express';
import {
  createBook,
  deleteBook,
  getBookById,
  getBooks,
  updateBook,
} from '../controllers/bookController.js';
import requireDatabase from '../middleware/dbCheck.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  validateCreateBook,
  validateObjectId,
  validateUpdateBook,
} from '../middleware/validateBook.js';

const router = Router();

// All book routes require an active MongoDB connection and an authenticated user.
router.use(requireDatabase, authenticate);

router
  .route('/')
  .get(getBooks)
  .post(authorize('admin', 'librarian'), validateCreateBook, createBook);

router
  .route('/:id')
  .get(validateObjectId, getBookById)
  .put(authorize('admin', 'librarian'), validateObjectId, validateUpdateBook, updateBook)
  .delete(authorize('admin'), validateObjectId, deleteBook);

export default router;
