const mongoose = require('mongoose');

const testPaperSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    required: true 
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  duration: { // in minutes
    type: Number,
    required: true,
    default: 60
  },
  passingScore: {
    type: Number,
    required: true,
    default: 60 // percentage
  },
  questions: [
    {
      questionText: {
        type: String,
        required: true
      },
      options: [
        {
          text: String,
          isCorrect: Boolean
        }
      ],
      type: {
        type: String,
        enum: ['multiple-choice', 'single-choice', 'text'],
        default: 'single-choice'
      },
      points: {
        type: Number,
        default: 1
      }
    }
  ],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Published', 'Active', 'Archived'],
    default: 'Draft'
  }
}, { timestamps: true });

module.exports = mongoose.model('TestPaper', testPaperSchema);