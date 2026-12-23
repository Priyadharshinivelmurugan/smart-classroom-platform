import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['mcq', 'true_false', 'multi_select', 'image_based', 'short_answer'],
      required: true,
      default: 'mcq',
    },
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: 1200,
    },
    imageUrl: { type: String, default: '' },
    options: {
      type: [optionSchema],
      default: [],
    },
    // Authoritative answer(s): option id(s) for mcq/true_false/multi_select/image_based, or string list for short_answer
    correctAnswers: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one correct answer is required',
      },
    },
    explanation: { type: String, trim: true, maxlength: 1500, default: '' },
    hint: { type: String, trim: true, maxlength: 300, default: '' },
    topic: { type: String, trim: true, default: 'General' },
    subject: { type: String, trim: true, default: 'General' },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    marks: { type: Number, default: 10, min: 1, max: 100 },
    timeLimit: { type: Number, default: 30, min: 5, max: 300 },
    tags: [{ type: String, trim: true }],
    inBank: { type: Boolean, default: true },
    source: {
      type: String,
      enum: ['manual', 'ai_draft'],
      default: 'manual',
    },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

questionSchema.index({ createdBy: 1, inBank: 1, createdAt: -1 });
questionSchema.index({ topic: 1, difficulty: 1, type: 1 });
questionSchema.index({ text: 'text', topic: 'text', subject: 'text', tags: 'text' });

// Strip answer key before sending to students prior to submission/review
questionSchema.methods.toStudentView = function () {
  return {
    _id: this._id,
    type: this.type,
    text: this.text,
    imageUrl: this.imageUrl,
    options: this.options,
    topic: this.topic,
    subject: this.subject,
    difficulty: this.difficulty,
    marks: this.marks,
    timeLimit: this.timeLimit,
    hasHint: Boolean(this.hint),
  };
};

export const Question = mongoose.model('Question', questionSchema);
