import express from 'express';
import { body } from 'express-validator';
import { Doubt, Notification } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { formatUploadedFile, uploadImage } from '../middleware/upload.js';

const router = express.Router();
router.use(protect);

// GET /api/doubts
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status = '', search = '', topic = '', classId = '' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (topic) filter.topic = topic;
    if (classId) filter.classId = classId;
    if (search) {
      const rx = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { topic: rx }];
    }

    const doubts = await Doubt.find(filter)
      .populate('author', 'fullName studentId role avatarUrl')
      .populate('classId', 'name subject')
      .populate('replies.author', 'fullName role designation')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({ doubts });
  })
);

// POST /api/doubts (student or teacher posts a question)
router.post(
  '/',
  uploadImage.single('image'),
  [
    body('title').trim().notEmpty().withMessage('Question title is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const doubt = await Doubt.create({
      title: req.body.title,
      description: req.body.description,
      topic: req.body.topic || 'General',
      classId: req.body.classId || null,
      author: req.user._id,
      imageUrl: req.file ? formatUploadedFile(req.file).url : '',
    });
    const populated = await Doubt.findById(doubt._id)
      .populate('author', 'fullName studentId role avatarUrl')
      .populate('classId', 'name subject');
    res.status(201).json({ message: 'Question posted.', doubt: populated });
  })
);

// POST /api/doubts/:id/reply
router.post(
  '/:id/reply',
  [body('message').trim().notEmpty().withMessage('Reply message cannot be empty.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ message: 'Doubt not found.' });

    doubt.replies.push({
      author: req.user._id,
      role: req.user.role,
      message: req.body.message,
      createdAt: new Date(),
    });
    await doubt.save();

    if (String(doubt.author) !== String(req.user._id)) {
      await Notification.create({
        user: doubt.author,
        type: 'doubt',
        title: `New reply to: ${doubt.title}`,
        message: `${req.user.fullName}: ${req.body.message.slice(0, 120)}`,
        link: req.user.role === 'teacher' ? '/student/doubts' : '/teacher/doubts',
      });
    }

    const updated = await Doubt.findById(doubt._id)
      .populate('author', 'fullName studentId role avatarUrl')
      .populate('classId', 'name subject')
      .populate('replies.author', 'fullName role designation');
    res.status(201).json({ message: 'Reply posted.', doubt: updated });
  })
);

// PATCH /api/doubts/:id/resolve (teacher marks resolved)
router.patch(
  '/:id/resolve',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const status = req.body.status === 'open' ? 'open' : 'resolved';
    const doubt = await Doubt.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          resolvedBy: status === 'resolved' ? req.user._id : null,
          resolvedAt: status === 'resolved' ? new Date() : null,
        },
      },
      { new: true }
    )
      .populate('author', 'fullName studentId role avatarUrl')
      .populate('classId', 'name subject')
      .populate('replies.author', 'fullName role designation');

    if (!doubt) return res.status(404).json({ message: 'Doubt not found.' });
    res.json({ message: `Doubt marked as ${status}.`, doubt });
  })
);

export default router;
