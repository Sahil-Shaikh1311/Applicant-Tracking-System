const nodemailer = require('nodemailer');

// Create a transporter object using SMTP transport
let transporter;

const initializeTransporter = () => {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Initialize the transporter when the module is loaded
initializeTransporter();

// Email templates for different notification types
const emailTemplates = {
  // Test related templates
  testAvailable: (candidateName, jobTitle, companyName) => ({
    subject: `New Test Available for ${jobTitle} at ${companyName}`,
    html: `
      <h1>Test Available</h1>
      <p>Hello ${candidateName},</p>
      <p>You have been shortlisted for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.</p>
      <p>A test has been assigned to you. Please log in to your account to take the test.</p>
      <p>Good luck!</p>
    `
  }),
  
  testStarted: (candidateName, testTitle, duration) => ({
    subject: `Test Started: ${testTitle}`,
    html: `
      <h1>Test Started</h1>
      <p>Hello ${candidateName},</p>
      <p>You have started the test: <strong>${testTitle}</strong>.</p>
      <p>The test duration is ${duration} minutes. Please complete it within the allocated time.</p>
      <p>Good luck!</p>
    `
  }),
  
  testCompleted: (candidateName, testTitle, score, passingScore, passed) => ({
    subject: `Test Completed: ${testTitle}`,
    html: `
      <h1>Test Completed</h1>
      <p>Hello ${candidateName},</p>
      <p>You have completed the test: <strong>${testTitle}</strong>.</p>
      <p>Your score: ${score}%</p>
      <p>Passing score: ${passingScore}%</p>
      <p>${passed ? 
        'Congratulations! You have passed the test. Your application has been moved to the next stage.' : 
        'Unfortunately, you did not pass the test. We encourage you to apply for other positions that match your skills.'}</p>
    `
  }),
  
  // Application related templates
  applicationSubmitted: (candidateName, jobTitle, companyName) => ({
    subject: `Application Submitted for ${jobTitle} at ${companyName}`,
    html: `
      <h1>Application Submitted</h1>
      <p>Hello ${candidateName},</p>
      <p>Thank you for applying for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.</p>
      <p>Your application has been received and is currently under review.</p>
      <p>We will notify you of any updates regarding your application status.</p>
    `
  }),
  
  applicationStatusUpdate: (candidateName, jobTitle, companyName, status) => ({
    subject: `Application Status Update for ${jobTitle} at ${companyName}`,
    html: `
      <h1>Application Status Update</h1>
      <p>Hello ${candidateName},</p>
      <p>Your application for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has been updated.</p>
      <p>Current status: <strong>${status}</strong></p>
      <p>Please log in to your account for more details.</p>
    `
  }),
  
  interviewScheduled: (candidateName, jobTitle, companyName, date, time, location, type) => ({
    subject: `Interview Scheduled for ${jobTitle} at ${companyName}`,
    html: `
      <h1>Interview Scheduled</h1>
      <p>Hello ${candidateName},</p>
      <p>We are pleased to inform you that you have been selected for an interview for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.</p>
      <p>Interview details:</p>
      <ul>
        <li><strong>Date:</strong> ${date}</li>
        <li><strong>Time:</strong> ${time}</li>
        <li><strong>Location:</strong> ${location}</li>
        <li><strong>Type:</strong> ${type}</li>
      </ul>
      <p>Please confirm your attendance by replying to this email or through your account dashboard.</p>
      <p>We look forward to meeting you!</p>
    `
  })
};

/**
 * Send an email notification
 * @param {string} to - Recipient email address
 * @param {string} templateName - Name of the email template to use
 * @param {Object} data - Data to populate the template
 * @returns {Promise} - Resolves with info about the sent email or rejects with error
 */
const sendEmail = async (to, templateName, data) => {
  try {
    if (!transporter) {
      initializeTransporter();
    }
    
    if (!emailTemplates[templateName]) {
      throw new Error(`Email template '${templateName}' not found`);
    }
    
    const template = emailTemplates[templateName](...data);
    
    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'ATS System'}" <${process.env.EMAIL_FROM || 'noreply@ats.com'}>`,
      to,
      subject: template.subject,
      html: template.html
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

module.exports = {
  sendEmail
};