const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log('Registration data:', { name, email, role }); // Log incoming data
  
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    user = new User({ 
      name, 
      email, 
      password: hashedPassword,
      role: role || 'admin' 
    });
    
    await user.save();
    console.log('User saved with role:', user.role); // Log saved user role
    
    const token = jwt.sign({ 
      id: user._id,
      role: user.role 
    }, process.env.JWT_SECRET, { expiresIn: '1d' });
    
    res.status(201).json({ token });
  } catch (err) {
    console.error('Registration error:', err); // Log detailed error
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ 
      id: user._id,
      role: user.role 
    }, process.env.JWT_SECRET, { expiresIn: '1d' });
    
    res.json({ token, role: user.role });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
