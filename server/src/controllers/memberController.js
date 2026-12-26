import Member from '../models/Member.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/members
 * Returns all members, with optional ?search= (matches name or email) and ?membershipType=.
 */
export const getMembers = asyncHandler(async (req, res) => {
  const { search, membershipType } = req.query;
  const filter = {};

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  if (typeof membershipType === 'string' && membershipType.trim()) {
    filter.membershipType = membershipType.trim().toLowerCase();
  }

  // Mongoose documents include virtual properties (membershipStatus) in JSON output.
  const members = await Member.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: members.length,
    data: members,
  });
});

/**
 * GET /api/members/:id
 * Returns a single member by MongoDB ObjectId.
 */
export const getMemberById = asyncHandler(async (req, res) => {
  const member = await Member.findById(req.params.id);

  if (!member) {
    throw new AppError(`Member not found with ID "${req.params.id}".`, 404);
  }

  res.status(200).json({
    success: true,
    data: member,
  });
});

/**
 * POST /api/members
 * Registers a new library member.
 */
export const createMember = asyncHandler(async (req, res) => {
  const member = await Member.create(req.body);

  res.status(201).json({
    success: true,
    message: 'Member registered successfully.',
    data: member,
  });
});

/**
 * PUT /api/members/:id
 * Updates an existing member's details.
 */
export const updateMember = asyncHandler(async (req, res) => {
  const member = await Member.findById(req.params.id);

  if (!member) {
    throw new AppError(`Member not found with ID "${req.params.id}".`, 404);
  }

  member.set(req.body);
  await member.save();

  res.status(200).json({
    success: true,
    message: 'Member updated successfully.',
    data: member,
  });
});

/**
 * DELETE /api/members/:id
 * Deletes a member record.
 */
export const deleteMember = asyncHandler(async (req, res) => {
  const member = await Member.findByIdAndDelete(req.params.id);

  if (!member) {
    throw new AppError(`Member not found with ID "${req.params.id}".`, 404);
  }

  res.status(200).json({
    success: true,
    message: 'Member deleted successfully.',
    data: { id: member._id },
  });
});
