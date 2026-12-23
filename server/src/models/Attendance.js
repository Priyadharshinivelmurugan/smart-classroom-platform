import mongoose from 'mongoose';

const attendanceRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'excused'],
      required: true,
      default: 'present',
    },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD normalized
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    records: [attendanceRecordSchema],
  },
  { timestamps: true }
);

attendanceSchema.index({ classId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ 'records.student': 1, date: -1 });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
