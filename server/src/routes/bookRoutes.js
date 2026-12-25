import { Router } from 'express';
import {
  createBook,
  deleteBook,
  getBookById,
  getBooks,
  updateBook,
} from '../controllers/bookController.js';
import requireDatabase from '../middleware/dbCheck.js';
import {
  validateCreateBook,
  validateObjectId,
  validateUpdateBook,
} from '../middleware/validateBook.js';

const router = Router();

// All book routes require an active MongoDB connection.
router.use(requireDatabase);

router.route('/').get(getBooks).post(validateCreateBook, createBook);

router
  .route('/:id')
  .get(validateObjectId, getBookById)
  .put(validateObjectId, validateUpdateBook, updateBook)
  .delete(validateObjectId, deleteBook);

export default router;
