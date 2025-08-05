const express = require('express');
const router = express.Router();
const TestPaper = require('../models/TestPaper');
const TestSubmission = require('../models/TestSubmission');
const Application = require('../models/Application');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { sendEmail } = require('../utils/emailService');


// Get available tests for the logged-in candidate
router.get('/available', auth, async (req, res) => {
  try {
    // Only candidates can access this route
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Find all shortlisted applications for this candidate
    const shortlistedApplications = await Application.find({
      applicant: req.user.id,
      status: 'Shortlisted'
    }).populate('job');

    // Get job IDs from shortlisted applications
    const jobIds = shortlistedApplications.map(app => app.job._id);

    // Find test papers for these jobs that are published
    const testPapers = await TestPaper.find({
      job: { $in: jobIds },
      status: 'Published'
    });

    // Check if the candidate has already started or completed these tests
    const availableTests = [];
    const user = await User.findById(req.user.id);
    
    for (const application of shortlistedApplications) {
      for (const testPaper of testPapers) {
        // Only include tests for the job in this application
        if (testPaper.job.toString() === application.job._id.toString()) {
          // Check if the candidate has already submitted this test
          const existingSubmission = await TestSubmission.findOne({
            testPaper: testPaper._id,
            candidate: req.user.id,
            application: application._id
          });
          
          // If no submission exists or the submission is not completed, include it
          if (!existingSubmission || existingSubmission.status !== 'Completed') {
            availableTests.push({
              testPaper,
              application,
              submission: existingSubmission
            });
            
            // Send email notification for newly available test if no submission exists
            if (!existingSubmission) {
              try {
                await sendEmail(
                  user.email,
                  'testAvailable',
                  [user.name, application.job.title, application.job.company]
                );
                console.log(`Test availability email sent to ${user.email}`);
              } catch (emailErr) {
                console.error('Failed to send test availability email:', emailErr);
              }
            }
          }
        }
      }
    }

    res.json(availableTests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});


// @route   POST api/test-submissions
// @desc    Start or submit a test
// @access  Private (Candidates only)
router.post('/', auth, async (req, res) => {
  try {
    // Check if user is a candidate
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ message: 'Only candidates can submit tests' });
    }

    const { testPaperId, applicationId, answers, isSubmission } = req.body;

    // Check if test paper exists
    const testPaper = await TestPaper.findById(testPaperId);
    if (!testPaper) {
      return res.status(404).json({ message: 'Test paper not found' });
    }

    // Check if application exists and belongs to this user
    const application = await Application.findOne({ 
      _id: applicationId,
      applicant: req.user.id
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found or not authorized' });
    }

    // Check if test is already in progress
    let testSubmission = await TestSubmission.findOne({
      testPaper: testPaperId,
      candidate: req.user.id,
      application: applicationId,
      status: { $ne: 'Completed' }
    });

    if (!testSubmission) {
      // Create new test submission
      testSubmission = new TestSubmission({
        testPaper: testPaperId,
        candidate: req.user.id,
        application: applicationId,
        startTime: new Date(),
        status: 'In Progress'
      });
      
      // Send email notification for test start
      try {
        const user = await User.findById(req.user.id);
        await sendEmail(
          user.email,
          'testStarted',
          [user.name, testPaper.title, testPaper.duration]
        );
        console.log(`Test started email sent to ${user.email}`);
      } catch (emailErr) {
        console.error('Failed to send test started email:', emailErr);
      }
    }

    // If this is a final submission
    if (isSubmission) {
      // Calculate score
      let totalScore = 0;
      let totalPossibleScore = 0;
      const processedAnswers = [];

      if (answers && answers.length > 0) {
        for (const answer of answers) {
          const question = testPaper.questions.id(answer.questionId);
          if (!question) continue;

          let isCorrect = false;
          let score = 0;
          totalPossibleScore += question.points;

          if (question.type === 'text') {
            // For text questions, admin will need to review manually
            processedAnswers.push({
              questionId: answer.questionId,
              textAnswer: answer.textAnswer,
              isCorrect: null,
              score: 0
            });
          } else {
            // For choice questions
            if (question.type === 'single-choice') {
              // Find the correct option
              const correctOption = question.options.find(o => o.isCorrect);
              isCorrect = answer.selectedOptions[0] === correctOption._id.toString();
            } else if (question.type === 'multiple-choice') {
              // For multiple choice, all correct options must be selected and no incorrect ones
              const correctOptionIds = question.options
                .filter(o => o.isCorrect)
                .map(o => o._id.toString());
              
              const selectedCorrectCount = answer.selectedOptions.filter(id => 
                correctOptionIds.includes(id)
              ).length;
              
              const selectedIncorrectCount = answer.selectedOptions.filter(id => 
                !correctOptionIds.includes(id)
              ).length;
              
              isCorrect = selectedCorrectCount === correctOptionIds.length && selectedIncorrectCount === 0;
            }

            score = isCorrect ? question.points : 0;
            totalScore += score;

            processedAnswers.push({
              questionId: answer.questionId,
              selectedOptions: answer.selectedOptions,
              isCorrect,
              score
            });
          }
        }
      }

      testSubmission.answers = processedAnswers;
      
      // Calculate percentage score
      const percentageScore = totalPossibleScore > 0 
        ? Math.round((totalScore / totalPossibleScore) * 100) 
        : 0;
      
      testSubmission.totalScore = percentageScore;
      testSubmission.endTime = new Date();
      testSubmission.status = 'Completed';
      
      // Check if the candidate passed the test
      const isPassed = percentageScore >= testPaper.passingScore;
      
      // Update application status if passed
      if (isPassed) {
        await Application.findByIdAndUpdate(
          applicationId,
          { status: 'TestPassed' }
        );
      }
      
      // Send email notification for test completion
      try {
        const user = await User.findById(req.user.id);
        await sendEmail(
          user.email,
          'testCompleted',
          [user.name, testPaper.title, percentageScore, testPaper.passingScore, isPassed]
        );
        console.log(`Test completion email sent to ${user.email}`);
      } catch (emailErr) {
        console.error('Failed to send test completion email:', emailErr);
      }
    }

    await testSubmission.save();
    res.status(201).json(testSubmission);
  } catch (err) {
    console.error('Error with test submission:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-submissions
// @desc    Get all test submissions (for admins) or user's submissions (for candidates)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let submissions;

    if (req.user.role === 'admin') {
      // Admins can see all submissions
      submissions = await TestSubmission.find()
        .populate('testPaper', 'title')
        .populate('candidate', 'name email')
        .populate('application', 'job')
        .sort({ createdAt: -1 });
    } else {
      // Candidates can only see their own submissions
      submissions = await TestSubmission.find({ candidate: req.user.id })
        .populate('testPaper', 'title')
        .populate('application', 'job')
        .sort({ createdAt: -1 });
    }

    res.json(submissions);
  } catch (err) {
    console.error('Error fetching test submissions:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-submissions/:id
// @desc    Get test submission by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const submission = await TestSubmission.findById(req.params.id)
      .populate('testPaper')
      .populate('candidate', 'name email')
      .populate('application');

    if (!submission) {
      return res.status(404).json({ message: 'Test submission not found' });
    }

    // Check if user is authorized to view this submission
    if (req.user.role !== 'admin' && submission.candidate._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this submission' });
    }

    res.json(submission);
  } catch (err) {
    console.error('Error fetching test submission:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Test submission not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-submissions/application/:applicationId
// @desc    Get test submissions for a specific application
// @access  Private
router.get('/application/:applicationId', auth, async (req, res) => {
  try {
    const applicationId = req.params.applicationId;
    
    // Check if application exists
    const application = await Application.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check authorization
    if (req.user.role !== 'admin' && application.applicant.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view these submissions' });
    }

    const submissions = await TestSubmission.find({ application: applicationId })
      .populate('testPaper', 'title')
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (err) {
    console.error('Error fetching application test submissions:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});


// @route   GET api/test-submissions/eligibility/:testId
// @desc    Check if a candidate is eligible to take a specific test
// @access  Private (Candidates only)
router.get('/eligibility/:testId', auth, async (req, res) => {
  try {
    // Only candidates can access this route
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ msg: 'Access denied' });
    }

    const testPaper = await TestPaper.findById(req.params.testId);
    if (!testPaper) {
      return res.status(404).json({ msg: 'Test paper not found', eligible: false });
    }

    // Find if the candidate has a shortlisted application for this job
    const shortlistedApplication = await Application.findOne({
      applicant: req.user.id,
      job: testPaper.job,
      status: 'Shortlisted'
    });

    if (!shortlistedApplication) {
      return res.status(403).json({ 
        msg: 'You must be shortlisted for this position to take the test', 
        eligible: false 
      });
    }

    // Check if the test is published
    if (testPaper.status !== 'Published') {
      return res.status(403).json({ 
        msg: 'This test is not currently published', 
        eligible: false 
      });
    }

    // Check if the candidate has already completed this test
    const existingSubmission = await TestSubmission.findOne({
      testPaper: testPaper._id,
      candidate: req.user.id,
      application: shortlistedApplication._id,
      status: 'Completed'
    });

    if (existingSubmission) {
      return res.status(403).json({ 
        msg: 'You have already completed this test', 
        eligible: false 
      });
    }

    // If all checks pass, the candidate is eligible
    res.json({ 
      eligible: true,
      applicationId: shortlistedApplication._id 
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/test-submissions/passed-candidates
// @desc    Get all candidates who have passed tests (admin only)
// @access  Private (Admin only)
router.get('/passed-candidates', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view passed candidates' });
    }

    // Find all applications with TestPassed status
    const applications = await Application.find({ status: 'TestPassed' })
      .populate('job', 'title company')
      .populate('applicant', 'name email')
      .sort({ updatedAt: -1 });

    res.json(applications);
  } catch (err) {
    console.error('Error fetching passed candidates:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;