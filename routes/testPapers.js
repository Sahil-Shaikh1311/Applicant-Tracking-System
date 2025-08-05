const express = require('express');
const router = express.Router();
const TestPaper = require('../models/TestPaper');
const TestSubmission = require('../models/TestSubmission');
const auth = require('../middleware/auth');

// @route   POST api/test-papers
// @desc    Create a test paper
// @access  Private (Admin only)
router.post('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to create test papers' });
    }

    const { 
      title, 
      description, 
      job, 
      duration, 
      passingScore,
      questions,
      status
    } = req.body;

    const newTestPaper = new TestPaper({
      title,
      description,
      job,
      duration: duration || 60,
      passingScore: passingScore || 60,
      questions: questions || [],
      createdBy: req.user.id,
      status: status || 'Draft'
    });

    const testPaper = await newTestPaper.save();
    res.status(201).json(testPaper);
  } catch (err) {
    console.error('Error creating test paper:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-papers
// @desc    Get all test papers
// @access  Private (Admin only)
router.get('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view test papers' });
    }

    const testPapers = await TestPaper.find()
      .populate('job', 'title company')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(testPapers);
  } catch (err) {
    console.error('Error fetching test papers:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-papers/:id
// @desc    Get test paper by ID
// @access  Private (Admin for all details, Candidate for assigned tests)
router.get('/:id', auth, async (req, res) => {
  try {
    const testPaper = await TestPaper.findById(req.params.id)
      .populate('job', 'title company')
      .populate('createdBy', 'name');

    if (!testPaper) {
      return res.status(404).json({ message: 'Test paper not found' });
    }

    // If user is candidate, only return published tests assigned to them
    if (req.user.role === 'candidate') {
      // Check if this test is published and assigned to this candidate
      if (testPaper.status !== 'Published') {
        return res.status(403).json({ message: 'Not authorized to view this test paper' });
      }
      
      // Don't send correct answers to candidates
      const sanitizedQuestions = testPaper.questions.map(q => ({
        _id: q._id,
        questionText: q.questionText,
        options: q.options.map(o => ({ text: o.text, _id: o._id })),
        type: q.type,
        points: q.points
      }));
      
      const sanitizedTestPaper = {
        _id: testPaper._id,
        title: testPaper.title,
        description: testPaper.description,
        job: testPaper.job,
        duration: testPaper.duration,
        questions: sanitizedQuestions,
        status: testPaper.status
      };
      
      return res.json(sanitizedTestPaper);
    }

    // Return full test paper for admin
    res.json(testPaper);
  } catch (err) {
    console.error('Error fetching test paper:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Test paper not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/test-papers/:id
// @desc    Update a test paper
// @access  Private (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update test papers' });
    }

    const testPaper = await TestPaper.findById(req.params.id);
    
    if (!testPaper) {
      return res.status(404).json({ message: 'Test paper not found' });
    }
    
    // Update test paper fields
    const { 
      title, 
      description, 
      job, 
      duration, 
      passingScore,
      questions,
      status
    } = req.body;
    
    if (title) testPaper.title = title;
    if (description) testPaper.description = description;
    if (job) testPaper.job = job;
    if (duration) testPaper.duration = duration;
    if (passingScore) testPaper.passingScore = passingScore;
    if (questions) testPaper.questions = questions;
    if (status) testPaper.status = status;
    
    await testPaper.save();
    res.json(testPaper);
  } catch (err) {
    console.error('Error updating test paper:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Test paper not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE api/test-papers/:id
// @desc    Delete a test paper
// @access  Private (Admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete test papers' });
    }

    const testPaper = await TestPaper.findById(req.params.id);
    
    if (!testPaper) {
      return res.status(404).json({ message: 'Test paper not found' });
    }
    
    await TestPaper.findByIdAndDelete(req.params.id);
    res.json({ message: 'Test paper removed' });
  } catch (err) {
    console.error('Error deleting test paper:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Test paper not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/test-papers/job/:jobId
// @desc    Get all test papers for a specific job
// @access  Private (Admin only)
router.get('/job/:jobId', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view job test papers' });
    }

    const jobId = req.params.jobId;

    const testPapers = await TestPaper.find({ job: jobId })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(testPapers);
  } catch (err) {
    console.error('Error fetching job test papers:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;