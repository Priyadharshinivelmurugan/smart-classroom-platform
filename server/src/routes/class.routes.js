import express from 'express';
import { body } from 'express-validator';
import { Class, ClassMember, Result, User } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateClassCode } from '../utils/gamePin.js';

const router = express.Router();
router.use(protect);

// GET /api/classes
router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'teacher') {
      const classes = await Class.find({ teacher: req.user._id, isArchived: false })
        .sort({ createdAt: -1 })
        .lean();

      const enriched = await Promise.all(
        classes.map(async (cls) => {
          const studentCount = await ClassMember.countDocuments({
            classId: cls._id,
            status: 'active',
          });
          const results = await Result.find({ classId: cls._id, status: 'completed' })
            .select('accuracy')
            .lean();
          const avgAccuracy = results.length
            ? Math.round(results.reduce((s, r) => s + (r.accuracy || 0), 0) / results.length)
            : 0;
          return { ...cls, studentCount, avgAccuracy, completedAttempts: results.length };
        })
      );
      return res.json({ classes: enriched });
    }

    // Student view: enrolled classes
    const memberships = await ClassMember.find({
      studentId: req.user._id,
      status: 'active',
    })
      .populate({
        path: 'classId',
        populate: { path: 'teacher', select: 'fullName email institutionName' },
      })
      .lean();

    const classes = memberships
      .map((m) => m.classId)
      .filter((c) => c && !c.isArchived);
    res.json({ classes });
  })
);

// POST /api/classes (teacher only)
router.post(
  '/',
  authorize('teacher'),
  [
    body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Class name is required.'),
    body('subject').trim().isLength({ min: 2, max: 80 }).withMessage('Subject is required.'),
  ],
  handleValidation,
  asyncHandler(async (req, res) => {
    const { name, subject, department = '', semester = '', description = '', accentColor = '#5548C8' } = req.body;
    let code = generateClassCode();
    while (await Class.findOne({ code }).lean()) {
      code = generateClassCode();
    }
    const cls = await Class.create({
      name,
      code,
      subject,
      department,
      semester,
      description,
      accentColor,
      teacher: req.user._id,
    });
    res.status(201).json({ message: 'Class created.', class: cls });
  })
);

// POST /api/classes/join (student joins via class code)
router.post(
  '/join',
  authorize('student'),
  [body('code').trim().notEmpty().withMessage('Class code is required.')],
  handleValidation,
  asyncHandler(async (req, res) => {
    const cls = await Class.findOne({
      code: String(req.body.code).trim().toUpperCase(),
      isArchived: false,
    });
    if (!cls) return res.status(404).json({ message: 'Class not found with that code.' });

    await ClassMember.findOneAndUpdate(
      { classId: cls._id, studentId: req.user._id },
      { $set: { status: 'active', joinedAt: new Date() } },
      { upsert: true, new: true }
    );
    res.json({ message: `Joined ${cls.name}.`, class: cls });
  })
);

// GET /api/classes/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const cls = await Class.findById(req.params.id).populate('teacher', 'fullName email');
    if (!cls) return res.status(404).json({ message: 'Class not found.' });

    if (req.user.role === 'teacher' && String(cls.teacher._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    if (req.user.role === 'student') {
      const member = await ClassMember.findOne({
        classId: cls._id,
        studentId: req.user._id,
        status: 'active',
      });
      if (!member) return res.status(403).json({ message: 'You are not enrolled in this class.' });
    }

    const members = await ClassMember.find({ classId: cls._id, status: 'active' })
      .populate('studentId', 'fullName studentId email department className xp level streak avatarUrl')
      .lean();

    const results = await Result.find({ classId: cls._id, status: 'completed' })
      .select('user accuracy scoreWithBonus completedAt quiz')
      .lean();

    const students = members
      .filter((m) => m.studentId)
      .map((m) => {
        const sResults = results.filter((r) => String(r.user) === String(m.studentId._id));
        const avgAccuracy = sResults.length
          ? Math.round(sResults.reduce((s, r) => s + r.accuracy, 0) / sResults.length)
          : 0;
        return {
          ...m.studentId,
          joinedAt: m.joinedAt,
          quizzesTaken: sResults.length,
          avgAccuracy,
        };
      });

    const avgAccuracy = results.length
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
      : 0;

    res.json({
      class: cls,
      students,
      stats: {
        studentCount: students.length,
        avgAccuracy,
        totalAttempts: results.length,
      },
    });
  })
);

// PATCH /api/classes/:id
router.patch(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const allowed = ['name', 'subject', 'department', 'semester', 'description', 'accentColor'];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const cls = await Class.findOneAndUpdate(
      { _id: req.params.id, teacher: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!cls) return res.status(404).json({ message: 'Class not found.' });
    res.json({ message: 'Class updated.', class: cls });
  })
);

// DELETE /api/classes/:id
router.delete(
  '/:id',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const cls = await Class.findOneAndDelete({ _id: req.params.id, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });
    await ClassMember.deleteMany({ classId: cls._id });
    res.json({ message: 'Class deleted.' });
  })
);

// POST /api/classes/:id/members (teacher adds student by id, email, or studentId)
router.post(
  '/:id/members',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const cls = await Class.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });

    const { studentUserId, identifier } = req.body;
    let student = null;
    if (studentUserId) {
      student = await User.findOne({ _id: studentUserId, role: 'student' });
    } else if (identifier) {
      const q = String(identifier).trim();
      student = await User.findOne({
        role: 'student',
        $or: [{ email: q.toLowerCase() }, { studentId: q.toUpperCase() }],
      });
    }
    if (!student) return res.status(404).json({ message: 'Student account not found.' });

    await ClassMember.findOneAndUpdate(
      { classId: cls._id, studentId: student._id },
      { $set: { status: 'active', joinedAt: new Date() } },
      { upsert: true, new: true }
    );
    res.status(201).json({
      message: `${student.fullName} added to ${cls.name}.`,
      student: student.toSafeObject(),
    });
  })
);

// DELETE /api/classes/:id/members/:studentId
router.delete(
  '/:id/members/:studentId',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const cls = await Class.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });
    await ClassMember.deleteOne({ classId: cls._id, studentId: req.params.studentId });
    res.json({ message: 'Student removed from class.' });
  })
);

export default router;
