import express from 'express';
import { Attendance, Class, ClassMember } from '../models/index.js';
import { authorize, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();
router.use(protect);

// GET /api/attendance/me (student personal attendance history & percentage)
router.get(
  '/me',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const docs = await Attendance.find({ 'records.student': req.user._id })
      .populate('classId', 'name subject code')
      .sort({ date: -1 })
      .lean();

    const history = docs.map((d) => {
      const rec = d.records.find((r) => String(r.student) === String(req.user._id));
      return {
        date: d.date,
        className: d.classId?.name || 'Class',
        subject: d.classId?.subject || '',
        status: rec?.status || 'absent',
        note: rec?.note || '',
      };
    });

    const total = history.length;
    const present = history.filter((h) => h.status === 'present').length;
    const late = history.filter((h) => h.status === 'late').length;
    const excused = history.filter((h) => h.status === 'excused').length;
    const absent = history.filter((h) => h.status === 'absent').length;
    const percentage = total ? Math.round(((present + late) / total) * 100) : 0;

    res.json({ history, summary: { total, present, late, excused, absent, percentage } });
  })
);

// GET /api/attendance/class/:classId?date=YYYY-MM-DD
router.get(
  '/class/:classId',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const cls = await Class.findOne({ _id: req.params.classId, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });

    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const members = await ClassMember.find({ classId: cls._id, status: 'active' })
      .populate('studentId', 'fullName studentId email')
      .lean();

    const sheet = await Attendance.findOne({ classId: cls._id, date }).lean();
    const recordMap = new Map((sheet?.records || []).map((r) => [String(r.student), r]));

    const rows = members
      .filter((m) => m.studentId)
      .map((m) => {
        const rec = recordMap.get(String(m.studentId._id));
        return {
          student: m.studentId,
          status: rec?.status || 'present',
          note: rec?.note || '',
        };
      });

    res.json({ classId: cls._id, date, exists: Boolean(sheet), rows });
  })
);

// GET /api/attendance/class/:classId/monthly?month=YYYY-MM
router.get(
  '/class/:classId/monthly',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const cls = await Class.findOne({ _id: req.params.classId, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });

    const month = String(req.query.month || new Date().toISOString().slice(0, 7));
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ message: 'Month must be in YYYY-MM format.' });
    }
    const sheets = await Attendance.find({
      classId: cls._id,
      date: { $regex: `^${month}` },
    })
      .sort({ date: 1 })
      .lean();

    const members = await ClassMember.find({ classId: cls._id, status: 'active' })
      .populate('studentId', 'fullName studentId')
      .lean();

    const summary = members
      .filter((m) => m.studentId)
      .map((m) => {
        const sid = String(m.studentId._id);
        let present = 0;
        let absent = 0;
        let late = 0;
        let excused = 0;
        for (const s of sheets) {
          const rec = s.records.find((r) => String(r.student) === sid);
          if (!rec) continue;
          if (rec.status === 'present') present += 1;
          else if (rec.status === 'absent') absent += 1;
          else if (rec.status === 'late') late += 1;
          else if (rec.status === 'excused') excused += 1;
        }
        const total = present + absent + late + excused;
        return {
          student: m.studentId,
          present,
          absent,
          late,
          excused,
          total,
          percentage: total ? Math.round(((present + late) / total) * 100) : 0,
        };
      });

    res.json({ month, sessionsCount: sheets.length, dates: sheets.map((s) => s.date), summary });
  })
);

// POST /api/attendance (create or update attendance sheet)
router.post(
  '/',
  authorize('teacher'),
  asyncHandler(async (req, res) => {
    const { classId, date, records = [] } = req.body;
    const cls = await Class.findOne({ _id: classId, teacher: req.user._id });
    if (!cls) return res.status(404).json({ message: 'Class not found.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) {
      return res.status(400).json({ message: 'Date must be in YYYY-MM-DD format.' });
    }

    const doc = await Attendance.findOneAndUpdate(
      { classId: cls._id, date },
      { $set: { markedBy: req.user._id, records } },
      { upsert: true, new: true }
    );

    res.json({ message: 'Attendance saved.', attendance: doc });
  })
);

export default router;
