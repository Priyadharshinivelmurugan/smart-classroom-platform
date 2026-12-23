import mongoose from 'mongoose';

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 80,
    },
    department: { type: String, trim: true, default: '' },
    semester: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    accentColor: {
      type: String,
      default: '#5548C8',
    },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

classSchema.index({ teacher: 1, createdAt: -1 });

export const Class = mongoose.model('Class', classSchema);
