import express from 'express';
import { body } from 'express-validator';
import { Question } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { uploadImage, formatUploadedFile } from '../middleware/upload.js';

const router = express.Router();
router.use(protect, authorize('teacher'));

// POST /api/questions/upload-image
router.post(
  '/upload-image',
  uploadImage.single('image'),
  (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Please select an image file.' });
    res.json({ imageUrl: formatUploadedFile(req.file).url });
  }
);

// GET /api/questions
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', topic = '', difficulty = '', type = '', subject = '' } = req.query;
    const filter = { createdBy: req.user._id, inBank: true };
    if (topic) filter.topic = topic;
    if (subject) filter.subject = subject;
    if (difficulty) filter.difficulty = difficulty;
    if (type) filter.type = type;
    if (search) {
      const rx = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ text: rx }, { topic: rx }, { subject: rx }, { tags: rx }];
    }

    const questions = await Question.find(filter).sort({ createdAt: -1 }).limit(300).lean();
    const topics = await Question.distinct('topic', { createdBy: req.user._id, inBank: true });
    const subjects = await Question.distinct('subject', { createdBy: req.user._id, inBank: true });

    res.json({ questions, topics, subjects });
  })
);

// POST /api/questions
router.post(
  '/',
  [
    body('text').trim().notEmpty().withMessage('Question text is required.'),
    body('type').isIn(['mcq', 'true_false', 'multi_select', 'image_based', 'short_answer']),
    body('correctAnswers').isArray({ min: 1 }).withMessage('Select at least one correct answer.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const {
      type,
      text,
      imageUrl = '',
      options = [],
      correctAnswers,
      explanation = '',
      hint = '',
      topic = 'General',
      subject = 'General',
      difficulty = 'medium',
      marks = 10,
      timeLimit = 30,
      tags = [],
      inBank = true,
      source = 'manual',
    } = req.body;

    const question = await Question.create({
      createdBy: req.user._id,
      type,
      text,
      imageUrl,
      options,
      correctAnswers,
      explanation,
      hint,
      topic,
      subject,
      difficulty,
      marks,
      timeLimit,
      tags,
      inBank,
      source,
    });
    res.status(201).json({ message: 'Question saved.', question });
  })
);

// PATCH /api/questions/:id
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const allowed = [
      'type', 'text', 'imageUrl', 'options', 'correctAnswers',
      'explanation', 'hint', 'topic', 'subject', 'difficulty', 'marks', 'timeLimit', 'tags', 'inBank',
    ];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const question = await Question.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!question) return res.status(404).json({ message: 'Question not found.' });
    res.json({ message: 'Question updated.', question });
  })
);

// DELETE /api/questions/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const question = await Question.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    if (!question) return res.status(404).json({ message: 'Question not found.' });
    res.json({ message: 'Question deleted.' });
  })
);

export default router;
