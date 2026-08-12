const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { JWT_SECRET } = require('../middleware/auth');

exports.register = async (req, res) => {
  const { email, password, role, name, enrollmentNo, deptId, semester } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ error: 'Email, password, and role are required.' });
  }

  if (!['Admin', 'Faculty', 'Student'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified.' });
  }

  try {
    // Check if user already exists
    const existingUser = await db.get('SELECT * FROM Users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let linkedId = null;

    // Based on role, create associated student/faculty record
    if (role === 'Student') {
      if (!name || !enrollmentNo || !deptId || !semester) {
        return res.status(400).json({ error: 'Student details (name, enrollmentNo, deptId, semester) are required.' });
      }
      
      const studentResult = await db.run(
        'INSERT INTO Students (name, enrollment_no, dept_id, semester, email, password) VALUES (?, ?, ?, ?, ?, ?)',
        [name, enrollmentNo, deptId, semester, email, passwordHash]
      );
      linkedId = studentResult.id;
    } else if (role === 'Faculty') {
      if (!name || !deptId) {
        return res.status(400).json({ error: 'Faculty details (name, deptId) are required.' });
      }
      const facultyResult = await db.run(
        'INSERT INTO Faculty (name, dept_id, email, password) VALUES (?, ?, ?, ?)',
        [name, deptId, email, passwordHash]
      );
      linkedId = facultyResult.id;
    }

    // Insert user credential record
    const userResult = await db.run(
      'INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)',
      [role, linkedId, email, passwordHash]
    );

    return res.status(201).json({ 
      message: 'User registered successfully.', 
      userId: userResult.id,
      linkedId 
    });
  } catch (err) {
    console.error('Registration controller error:', err);
    return res.status(500).json({ error: 'Database error occurred during registration.' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await db.get('SELECT * FROM Users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Fetch details of linked entity for frontend context
    let profileDetails = null;
    if (user.role === 'Student') {
      profileDetails = await db.get('SELECT * FROM Students WHERE student_id = ?', [user.linked_id]);
    } else if (user.role === 'Faculty') {
      profileDetails = await db.get('SELECT * FROM Faculty WHERE faculty_id = ?', [user.linked_id]);
    }

    const token = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role, linkedId: user.linked_id },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      message: 'Login successful.',
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        role: user.role,
        linkedId: user.linked_id,
        profile: profileDetails
      }
    });
  } catch (err) {
    console.error('Login controller error:', err);
    return res.status(500).json({ error: 'Database error occurred during login.' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await db.get('SELECT user_id, role, linked_id, email FROM Users WHERE user_id = ?', [req.user.userId]);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let profile = null;
    if (user.role === 'Student') {
      profile = await db.get('SELECT * FROM Students WHERE student_id = ?', [user.linked_id]);
    } else if (user.role === 'Faculty') {
      profile = await db.get('SELECT * FROM Faculty WHERE faculty_id = ?', [user.linked_id]);
    }

    return res.json({ user, profile });
  } catch (err) {
    console.error('getMe controller error:', err);
    return res.status(500).json({ error: 'Database error.' });
  }
};
