const mongoose = require('mongoose');

const testSubmissionSchema = new mongoose.Schema({
  testPaper: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TestPaper',
    required: true
  },
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true
  },
  answers: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      selectedOptions: [String], // For multiple choice
      textAnswer: String, // For text questions
      isCorrect: Boolean,
      score: Number
    }
  ],
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  totalScore: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['In Progress', 'Completed', 'Expired'],
    default: 'In Progress'
  }
}, { timestamps: true });

module.exports = mongoose.model('TestSubmission', testSubmissionSchema);