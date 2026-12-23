import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    textResponse: { type: String, trim: true, maxlength: 4000, default: '' },
    files: [
      {
        originalName: { type: String },
        filename: { type: String },
        url: { type: String },
        mimeType: { type: String },
        size: { type: Number },
      },
    ],
    status: {
      type: String,
      enum: ['submitted', 'late', 'graded'],
      default: 'submitted',
    },
    marks: { type: Number, default: null, min: 0 },
    feedback: { type: String, trim: true, maxlength: 2000, default: '' },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    submittedAt: { type: Date, default: Date.now },
    gradedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });
submissionSchema.index({ student: 1, submittedAt: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
