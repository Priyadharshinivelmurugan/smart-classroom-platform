import express from 'express';
import { body } from 'express-validator';
import { Announcement, ClassMember, Notification } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect);

// GET /api/announcements
router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'teacher') {
      const announcements = await Announcement.find({ author: req.user._id })
        .populate('classIds', 'name code')
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ announcements });
    }

    const memberships = await ClassMember.find({ studentId: req.user._id, status: 'active' })
      .select('classId')
      .lean();
    const classIds = memberships.map((m) => m.classId);

    const announcements = await Announcement.find({
      $or: [{ classIds: { $size: 0 } }, { classIds: { $in: classIds } }],
    })
      .populate('author', 'fullName designation')
      .populate('classIds', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      announcements: announcements.map((a) => ({
        ...a,
        isRead: (a.readBy || []).some((id) => String(id) === String(req.user._id)),
      })),
    });
  })
);

// POST /api/announcements (teacher creates)
router.post(
  '/',
  authorize('teacher'),
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('body').trim().notEmpty().withMessage('Announcement content is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { title, body: textBody, classIds = [], priority = 'normal' } = req.body;
    const announcement = await Announcement.create({
      title,
      body: textBody,
      author: req.user._id,
      classIds: Array.isArray(classIds) ? classIds : [],
      priority,
    });

    if (classIds.length > 0) {
      const members = await ClassMember.find({ classId: { $in: classIds }, status: 'active' })
        .select('studentId')
        .lean();
      const uniqueIds = [...new Set(members.map((m) => String(m.studentId)))];
      if (uniqueIds.length > 0) {
        await Notification.insertMany(
          uniqueIds.map((sid) => ({
            user: sid,
            type: 'announcement',
            title: `Announcement: ${title}`,
            message: textBody.slice(0, 140),
            link: '/student/announcements',
          }))
        );
      }
    }

    res.status(201).json({ message: 'Announcement published.', announcement });
  })
);

// PATCH /api/announcements/:id
router.patch(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const allowed = ['title', 'body', 'classIds', 'priority'];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const doc = await Announcement.findOneAndUpdate(
      { _id: req.params.id, author: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!doc) return res.status(404).json({ message: 'Announcement not found.' });
    res.json({ message: 'Announcement updated.', announcement: doc });
  })
);

// PATCH /api/announcements/:id/read (student marks read)
router.patch(
  '/:id/read',
  authorize('student'),
  asyncHandler(async (req, res) => {
    await Announcement.updateOne(
      { _id: req.params.id },
      { $addToSet: { readBy: req.user._id } }
    );
    res.json({ ok: true });
  })
);

// DELETE /api/announcements/:id
router.delete(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const doc = await Announcement.findOneAndDelete({ _id: req.params.id, author: req.user._id });
    if (!doc) return res.status(404).json({ message: 'Announcement not found.' });
    res.json({ message: 'Announcement deleted.' });
  })
);

export default router;
