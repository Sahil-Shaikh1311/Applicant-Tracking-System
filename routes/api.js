const express = require('express');
const router = express.Router();

// This file controls access to API routes
// You can add any general API middleware here

// Prevent direct access to the uploads folder
router.get('/uploads/*', (req, res) => {
  res.status(403).json({ message: 'Direct access to uploads is forbidden' });
});

module.exports = router;
