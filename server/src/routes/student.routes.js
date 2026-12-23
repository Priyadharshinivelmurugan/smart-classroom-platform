import express from 'express';
import { ClassMember, Result, User } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect, authorize('teacher'));

// GET /api/students (search & filter across directory)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department = '', classId = '' } = req.query;
    const filter = { role: 'student', isActive: true };

    if (department) filter.department = department;
    if (search) {
      const rx = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { studentId: rx }, { className: rx }];
    }

    if (classId) {
      const memberships = await ClassMember.find({ classId, status: 'active' }).select('studentId').lean();
      filter._id = { $in: memberships.map((m) => m.studentId) };
    }

    const students = await User.find(filter)
      .select('fullName studentId email department className xp level streak avatarUrl createdAt lastLoginAt')
      .sort({ fullName: 1 })
      .limit(200)
      .lean();

    const ids = students.map((s) => s._id);
    const results = await Result.find({ user: { $in: ids }, status: 'completed' })
      .select('user accuracy marksEarned totalMarks')
      .lean();

    const statsMap = new Map();
    for (const r of results) {
      const key = String(r.user);
      const entry = statsMap.get(key) || { count: 0, sumAccuracy: 0 };
      entry.count += 1;
      entry.sumAccuracy += r.accuracy || 0;
      statsMap.set(key, entry);
    }

    const departments = await User.distinct('department', { role: 'student', department: { $ne: '' } });

    const enriched = students.map((s) => {
      const st = statsMap.get(String(s._id)) || { count: 0, sumAccuracy: 0 };
      return {
        ...s,
        quizzesTaken: st.count,
        avgAccuracy: st.count ? Math.round(st.sumAccuracy / st.count) : 0,
      };
    });

    res.json({ students: enriched, departments });
  })
);

// GET /api/students/pending-teachers (approved teacher acts as admin to approve new teachers)
router.get(
  '/pending-teachers',
  asyncHandler(async (_req, res) => {
    const pending = await User.find({ role: 'teacher', isApproved: false })
      .select('fullName email institutionName createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ pending });
  })
);

// PATCH /api/students/approve-teacher/:id
router.patch(
  '/approve-teacher/:id',
  asyncHandler(async (req, res) => {
    const teacher = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'teacher' },
      { $set: { isApproved: true } },
      { new: true }
    );
    if (!teacher) return res.status(404).json({ message: 'Teacher account not found.' });
    res.json({ message: `${teacher.fullName} approved as Teacher/Admin.` });
  })
);

// GET /api/students/:id (detailed profile)
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const student = await User.findOne({ _id: req.params.id, role: 'student' })
      .select('-password')
      .lean();
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const classes = await ClassMember.find({ studentId: student._id, status: 'active' })
      .populate('classId', 'name code subject')
      .lean();

    const results = await Result.find({ user: student._id, status: 'completed' })
      .populate('quiz', 'title subject mode totalMarks')
      .sort({ completedAt: -1 })
      .limit(30)
      .lean();

    const avgAccuracy = results.length
      ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
      : 0;

    res.json({
      student,
      classes: classes.map((c) => c.classId).filter(Boolean),
      results,
      summary: {
        totalQuizzes: results.length,
        avgAccuracy,
        bestAccuracy: results.length ? Math.max(...results.map((r) => r.accuracy)) : 0,
      },
    });
  })
);

export default router;
