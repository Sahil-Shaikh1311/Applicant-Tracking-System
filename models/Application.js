const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  applicant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  resumePath: {
    type: String,
    required: true
  },
  resumeFilename: {
    type: String,
    required: true
  },
  resumeScore: {
    type: Number,
    default: 0
  },
  resumeAnalysis: {
    type: Object,
    default: null
  },
  coverLetter: {
    type: String,
    required: false
  },
  status: {
    type: String,
    enum: ['Pending', 'Reviewed', 'Shortlisted', 'Rejected', 'TestPassed', 'AwaitingInterview', 'Interviewed', 'Offered', 'Hired'],
    default: 'Pending'
  },
  notes: {
    type: String
  },
  // New fields for interview scheduling
  interviewDate: {
    type: Date
  },
  interviewTime: {
    type: String
  },
  interviewLocation: {
    type: String
  },
  interviewType: {
    type: String,
    enum: ['In-person', 'Phone', 'Video'],
    default: 'In-person'
  },
  interviewers: [{
    type: String
  }],
  interviewNotes: {
    type: String
  }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);