import express from 'express';
import { body } from 'express-validator';
import { Assignment, Class, ClassMember, Notification, Submission } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { formatUploadedFile, uploadAttachment } from '../middleware/upload.js';

const router = express.Router();
router.use(protect);

// GET /api/assignments
router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'teacher') {
      const assignments = await Assignment.find({ teacher: req.user._id })
        .populate('classIds', 'name code subject')
        .sort({ createdAt: -1 })
        .lean();

      const enriched = await Promise.all(
        assignments.map(async (a) => {
          const submissionCount = await Submission.countDocuments({ assignment: a._id });
          const gradedCount = await Submission.countDocuments({ assignment: a._id, status: 'graded' });
          return { ...a, submissionCount, gradedCount };
        })
      );
      return res.json({ assignments: enriched });
    }

    // Student view
    const memberships = await ClassMember.find({ studentId: req.user._id, status: 'active' })
      .select('classId')
      .lean();
    const classIds = memberships.map((m) => m.classId);

    const assignments = await Assignment.find({ classIds: { $in: classIds } })
      .populate('classIds', 'name subject')
      .populate('teacher', 'fullName')
      .sort({ dueDate: 1 })
      .lean();

    const subs = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignments.map((a) => a._id) },
    }).lean();
    const subMap = new Map(subs.map((s) => [String(s.assignment), s]));

    res.json({
      assignments: assignments.map((a) => ({
        ...a,
        mySubmission: subMap.get(String(a._id)) || null,
      })),
    });
  })
);

// POST /api/assignments (teacher creates assignment with optional reference files)
router.post(
  '/',
  authorize('teacher'),
  uploadAttachment.array('files', 5),
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('instructions').trim().notEmpty().withMessage('Instructions are required.'),
    body('dueDate').notEmpty().withMessage('Due date is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { title, instructions, dueDate, maxMarks = 100 } = req.body;
    let classIds = req.body.classIds || [];
    if (typeof classIds === 'string') {
      try {
        classIds = JSON.parse(classIds);
      } catch {
        classIds = [classIds];
      }
    }
    if (!Array.isArray(classIds) || classIds.length === 0) {
      return res.status(400).json({ message: 'Select at least one class.' });
    }
    const ownedCount = await Class.countDocuments({
      _id: { $in: classIds },
      teacher: req.user._id,
    });
    if (ownedCount !== new Set(classIds.map(String)).size) {
      return res.status(403).json({ message: 'One or more selected classes do not belong to you.' });
    }

    const attachments = (req.files || []).map(formatUploadedFile);
    const assignment = await Assignment.create({
      title,
      instructions,
      teacher: req.user._id,
      classIds,
      dueDate: new Date(dueDate),
      maxMarks: Number(maxMarks) || 100,
      attachments,
    });

    const members = await ClassMember.find({ classId: { $in: classIds }, status: 'active' })
      .select('studentId')
      .lean();
    const uniqueStudents = [...new Set(members.map((m) => String(m.studentId)))];
    if (uniqueStudents.length > 0) {
      await Notification.insertMany(
        uniqueStudents.map((sid) => ({
          user: sid,
          type: 'assignment',
          title: `New Assignment: ${title}`,
          message: `Due ${new Date(dueDate).toLocaleDateString()}`,
          link: '/student/assignments',
        }))
      );
    }

    res.status(201).json({ message: 'Assignment published.', assignment });
  })
);

// GET /api/assignments/:id/submissions (teacher views submissions)
router.get(
  '/:id/submissions',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const assignment = await Assignment.findOne({ _id: req.params.id, teacher: req.user._id })
      .populate('classIds', 'name')
      .lean();
    if (!assignment) return res.status(404).json({ message: 'Assignment not found.' });

    const submissions = await Submission.find({ assignment: assignment._id })
      .populate('student', 'fullName studentId email avatarUrl')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ assignment, submissions });
  })
);

// POST /api/assignments/:id/submit (student uploads submission)
router.post(
  '/:id/submit',
  authorize('student'),
  uploadAttachment.array('files', 5),
  asyncHandler(async (req, res) => {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found.' });
    const enrolled = await ClassMember.exists({
      classId: { $in: assignment.classIds },
      studentId: req.user._id,
      status: 'active',
    });
    if (!enrolled) {
      return res.status(403).json({ message: 'You are not enrolled in a class for this assignment.' });
    }

    const files = (req.files || []).map(formatUploadedFile);
    const textResponse = String(req.body.textResponse || '').trim();
    if (!textResponse && files.length === 0) {
      return res.status(400).json({ message: 'Provide a text response or upload a file.' });
    }

    const isLate = Date.now() > new Date(assignment.dueDate).getTime();
    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user._id },
      {
        $set: {
          textResponse,
          files,
          status: isLate ? 'late' : 'submitted',
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: 'Assignment submitted.', submission });
  })
);

// PATCH /api/assignments/submissions/:submissionId/grade (teacher grades & provides feedback)
router.patch(
  '/submissions/:submissionId/grade',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const { marks, feedback = '' } = req.body;
    const submission = await Submission.findById(req.params.submissionId).populate('assignment');
    if (!submission || String(submission.assignment.teacher) !== String(req.user._id)) {
      return res.status(404).json({ message: 'Submission not found.' });
    }

    submission.marks = marks !== undefined && marks !== '' ? Number(marks) : null;
    submission.feedback = String(feedback).trim();
    submission.status = 'graded';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();
    await submission.save();

    await Notification.create({
      user: submission.student,
      type: 'assignment',
      title: `Submission Graded: ${submission.assignment.title}`,
      message: `Marks: ${submission.marks ?? '-'}/${submission.assignment.maxMarks}`,
      link: '/student/assignments',
    });

    res.json({ message: 'Submission graded.', submission });
  })
);

// DELETE /api/assignments/:id
router.delete(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const assignment = await Assignment.findOneAndDelete({ _id: req.params.id, teacher: req.user._id });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found.' });
    await Submission.deleteMany({ assignment: assignment._id });
    res.json({ message: 'Assignment deleted.' });
  })
);

export default router;
