const express = require('express');
const router = express.Router();
const Application = require('../models/Application');
const Job = require('../models/Job');
const User = require('../models/User');
const auth = require('../middleware/auth');
const upload = require('../middleware/fileUpload');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { sendEmail } = require('../utils/emailService');

// @route   POST api/applications
// @desc    Submit a job application with resume upload
// @access  Private (Candidates only)
router.post('/', auth, upload.single('resume'), async (req, res) => {
  try {
    // Check if user is a candidate
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ message: 'Only candidates can submit applications' });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a resume in PDF format' });
    }

    const { jobId, coverLetter } = req.body;

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      // Remove uploaded file if job not found
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Job not found' });
    }

    // Check if job is open
    if (job.status !== 'Open') {
      // Remove uploaded file if job is not open
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'This job is not accepting applications' });
    }

    // Check if user already applied
    const existingApplication = await Application.findOne({
      job: jobId,
      applicant: req.user.id
    });

    if (existingApplication) {
      // Remove uploaded file if application already exists
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    // Create the application object
    const newApplication = new Application({
      job: jobId,
      applicant: req.user.id,
      resumePath: req.file.path,
      resumeFilename: req.file.originalname,
      coverLetter,
      status: 'Pending'
    });

    // Save the application first to get an ID
    const application = await newApplication.save();
    
    // Now analyze the resume using our Python script
    analyzeResume(application._id, req.file.path, job);
    
    // Send email notification for application submission
    try {
      const user = await User.findById(req.user.id);
      await sendEmail(
        user.email,
        'applicationSubmitted',
        [user.name, job.title, job.company]
      );
      console.log(`Application submission confirmation email sent to ${user.email}`);
    } catch (emailErr) {
      console.error('Failed to send application submission email:', emailErr);
    }

    res.status(201).json(application);
  } catch (err) {
    console.error('Error submitting application:', err.message);
    
    // Clean up file if there was an error during submission
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to analyze resume asynchronously
const analyzeResume = async (applicationId, resumePath, job) => {
  try {
    // Get job description and requirements
    const jobText = `${job.description} ${job.requirements}`;
    
    // Call Python script to analyze resume
    const pythonProcess = spawn('python', [
      path.join(__dirname, '../utils/resume_analyzer.py'), 
      resumePath,
      jobText
    ]);

    let result = '';
    
    pythonProcess.stdout.on('data', (data) => {
      result += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      console.error(`Resume analysis error: ${data}`);
    });

    pythonProcess.on('close', async (code) => {
      try {
        if (code === 0 && result) {
          const analysis = JSON.parse(result);
          
          // Update application with score and full analysis
          await Application.findByIdAndUpdate(applicationId, {
            resumeScore: analysis.score,
            resumeAnalysis: analysis
          });
          
          console.log(`Resume analysis complete for application ${applicationId}, score: ${analysis.score}`);
        } else {
          console.error(`Resume analysis failed with code ${code}`);
        }
      } catch (err) {
        console.error('Error updating resume score:', err);
      }
    });
  } catch (err) {
    console.error('Error analyzing resume:', err);
  }
};

// @route   GET api/applications
// @desc    Get all applications (for admins) or user's applications (for candidates)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let applications;

    if (req.user.role === 'admin') {
      // Admins can see all applications
      applications = await Application.find()
        .populate('job', 'title company')
        .populate('applicant', 'name email')
        .sort({ createdAt: -1 });
    } else {
      // Candidates can only see their own applications
      applications = await Application.find({ applicant: req.user.id })
        .populate('job', 'title company')
        .sort({ createdAt: -1 });
    }

    res.json(applications);
  } catch (err) {
    console.error('Error fetching applications:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/applications/job/:jobId
// @desc    Get all applications for a specific job (admin only)
// @access  Private (Admin only)
router.get('/job/:jobId', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view job applications' });
    }

    const jobId = req.params.jobId;

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Get all applications for this job
    const applications = await Application.find({ job: jobId })
      .populate('applicant', 'name email')
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    console.error('Error fetching job applications:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/applications/stats/job/:jobId
// @desc    Get application statistics for a specific job (admin only)
// @access  Private (Admin only)
router.get('/stats/job/:jobId', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view application statistics' });
    }

    const jobId = req.params.jobId;

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Get count of applications by status
    const totalApplications = await Application.countDocuments({ job: jobId });
    const pendingCount = await Application.countDocuments({ job: jobId, status: 'Pending' });
    const reviewedCount = await Application.countDocuments({ job: jobId, status: 'Reviewed' });
    const shortlistedCount = await Application.countDocuments({ job: jobId, status: 'Shortlisted' });
    const rejectedCount = await Application.countDocuments({ job: jobId, status: 'Rejected' });
    const interviewedCount = await Application.countDocuments({ job: jobId, status: 'Interviewed' });
    const offeredCount = await Application.countDocuments({ job: jobId, status: 'Offered' });
    const hiredCount = await Application.countDocuments({ job: jobId, status: 'Hired' });

    res.json({
      totalApplications,
      statusCounts: {
        pending: pendingCount,
        reviewed: reviewedCount,
        shortlisted: shortlistedCount,
        rejected: rejectedCount,
        interviewed: interviewedCount,
        offered: offeredCount,
        hired: hiredCount
      }
    });
  } catch (err) {
    console.error('Error fetching application statistics:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/applications/awaiting-interview
// @desc    Get all applications with status 'AwaitingInterview' (admin only)
// @access  Private (Admin only)
router.get('/awaiting-interview', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view applications' });
    }

    // Get all applications with status 'AwaitingInterview'
    const applications = await Application.find({ status: 'AwaitingInterview' })
      .populate('job', 'title company')
      .populate('applicant', 'name email')
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    console.error('Error fetching awaiting interview applications:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/applications/:id/schedule-interview
// @desc    Schedule an interview for an application
// @access  Private (Admin only)
router.put('/:id/schedule-interview', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to schedule interviews' });
    }

    const { 
      interviewDate, 
      interviewTime, 
      interviewLocation, 
      interviewType,
      interviewers,
      interviewNotes 
    } = req.body;

    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Update interview details
    application.interviewDate = interviewDate;
    application.interviewTime = interviewTime;
    application.interviewLocation = interviewLocation;
    application.interviewType = interviewType || 'In-person';
    application.interviewers = interviewers || [];
    application.interviewNotes = interviewNotes;
    
    // Update status to AwaitingInterview
    application.status = 'AwaitingInterview';

    await application.save();
    
    // Send email notification for interview scheduling
    try {
      // Get job and user details
      const job = await Job.findById(application.job).populate('company', 'name');
      const user = await User.findById(application.applicant);
      
      if (user && job) {
        // Format date for email
        const formattedDate = new Date(interviewDate).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        
        await sendEmail(
          user.email,
          'interviewScheduled',
          [user.name, job.title, job.company || 'Our Company', formattedDate, interviewTime, interviewLocation, interviewType]
        );
        console.log(`Interview scheduling email sent to ${user.email}`);
      }
    } catch (emailErr) {
      console.error('Failed to send interview scheduling email:', emailErr);
    }
    
    res.json(application);
  } catch (err) {
    console.error('Error scheduling interview:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/applications/:id
// @desc    Get application by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('job')
      .populate('applicant', 'name email');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if user is authorized to view this application
    if (req.user.role !== 'admin' && application.applicant._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this application' });
    }

    res.json(application);
  } catch (err) {
    console.error('Error fetching application:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/applications/:id
// @desc    Update application status (admin only)
// @access  Private (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update applications' });
    }

    const { status, notes } = req.body;

    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Store old status for comparison
    const oldStatus = application.status;
    
    // Update application fields
    if (status) application.status = status;
    if (notes) application.notes = notes;

    await application.save();
    
    // Send email notification for status update if status changed
    if (status && status !== oldStatus) {
      try {
        // Get job and user details
        const job = await Job.findById(application.job);
        const user = await User.findById(application.applicant);
        
        if (user && job) {
          await sendEmail(
            user.email,
            'applicationStatusUpdate',
            [user.name, job.title, job.company, status]
          );
          console.log(`Status update email sent to ${user.email}`);
        }
      } catch (emailErr) {
        console.error('Failed to send status update email:', emailErr);
      }
    }
    
    res.json(application);
  } catch (err) {
    console.error('Error updating application:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/applications/:id/resume
// @desc    Download the resume for an application
// @access  Private
router.get('/:id/resume', auth, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('applicant', 'name');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if user is authorized to download this resume
    if (req.user.role !== 'admin' && application.applicant._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to download this resume' });
    }

    // Check if file exists
    if (!fs.existsSync(application.resumePath)) {
      return res.status(404).json({ message: 'Resume file not found' });
    }

    // Set filename for download (original filename from when it was uploaded)
    const filename = application.resumeFilename;
    
    // Send the file
    res.download(application.resumePath, filename);
  } catch (err) {
    console.error('Error downloading resume:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;