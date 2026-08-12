const db = require('../database');
const bcrypt = require('bcryptjs');

// Get all students or single student profile
exports.getStudents = async (req, res) => {
  try {
    const { role, linkedId } = req.user;

    if (role === 'Student') {
      const student = await db.get(
        `SELECT s.*, d.name AS department_name 
         FROM Students s 
         JOIN Departments d ON s.dept_id = d.dept_id 
         WHERE s.student_id = ?`,
        [linkedId]
      );
      return res.json(student ? [student] : []);
    }

    // Admin & Faculty can filter and paginate
    const { semester, deptId, search, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let queryStr = `
      SELECT s.*, d.name AS department_name 
      FROM Students s 
      JOIN Departments d ON s.dept_id = d.dept_id
      WHERE 1=1
    `;
    const params = [];

    if (semester) {
      queryStr += ` AND s.semester = ?`;
      params.push(semester);
    }
    if (deptId) {
      queryStr += ` AND s.dept_id = ?`;
      params.push(deptId);
    }
    if (search) {
      queryStr += ` AND (s.name LIKE ? OR s.enrollment_no LIKE ? OR s.email LIKE ?)`;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Get count for pagination
    const countQueryStr = `SELECT COUNT(*) AS count FROM (${queryStr})`;
    const countResult = await db.get(countQueryStr, params);

    // Apply pagination
    queryStr += ` ORDER BY s.name ASC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const students = await db.all(queryStr, params);

    return res.json({
      total: countResult.count,
      page: parseInt(page),
      limit: parseInt(limit),
      students
    });
  } catch (err) {
    console.error('Fetch students error:', err);
    return res.status(500).json({ error: 'Failed to fetch student data.' });
  }
};

// Create a new student profile
exports.createStudent = async (req, res) => {
  const { name, enrollmentNo, deptId, semester, email, password } = req.body;

  if (!name || !enrollmentNo || !deptId || !semester || !email) {
    return res.status(400).json({ error: 'Name, enrollmentNo, deptId, semester, and email are required.' });
  }

  try {
    // Check duplicate email / enrollment
    const dupCheck = await db.get('SELECT student_id FROM Students WHERE email = ? OR enrollment_no = ?', [email, enrollmentNo]);
    if (dupCheck) {
      return res.status(400).json({ error: 'Email or Enrollment Number already exists.' });
    }

    const defaultPassword = password || 'student123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // Insert student
    const studentResult = await db.run(
      'INSERT INTO Students (name, enrollment_no, dept_id, semester, email, password) VALUES (?, ?, ?, ?, ?, ?)',
      [name, enrollmentNo, deptId, semester, email, passwordHash]
    );

    // Add corresponding record in Users table
    await db.run(
      'INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)',
      ['Student', studentResult.id, email, passwordHash]
    );

    return res.status(201).json({
      message: 'Student created successfully.',
      studentId: studentResult.id
    });
  } catch (err) {
    console.error('Create student error:', err);
    return res.status(500).json({ error: 'Failed to create student.' });
  }
};

// Update student profile
exports.updateStudent = async (req, res) => {
  const { id } = req.params;
  const { name, deptId, semester, email } = req.body;

  try {
    const student = await db.get('SELECT * FROM Students WHERE student_id = ?', [id]);
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    // Authorization: Admin can update any student. A student can update their own details.
    if (req.user.role === 'Student' && req.user.linkedId !== parseInt(id)) {
      return res.status(403).json({ error: 'You are not authorized to update this student.' });
    }

    const finalName = name || student.name;
    const finalDept = deptId || student.dept_id;
    const finalSem = semester || student.semester;
    const finalEmail = email || student.email;

    await db.run(
      'UPDATE Students SET name = ?, dept_id = ?, semester = ?, email = ? WHERE student_id = ?',
      [finalName, finalDept, finalSem, finalEmail, id]
    );

    // Update email in Users table too if it was changed
    if (email && email !== student.email) {
      await db.run('UPDATE Users SET email = ? WHERE role = ? AND linked_id = ?', [email, 'Student', id]);
    }

    return res.json({ message: 'Student details updated successfully.' });
  } catch (err) {
    console.error('Update student error:', err);
    return res.status(500).json({ error: 'Failed to update student details.' });
  }
};

// Delete student profile
exports.deleteStudent = async (req, res) => {
  const { id } = req.params;

  try {
    const student = await db.get('SELECT * FROM Students WHERE student_id = ?', [id]);
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    await db.run('DELETE FROM Users WHERE role = ? AND linked_id = ?', ['Student', id]);
    await db.run('DELETE FROM Students WHERE student_id = ?', [id]);

    return res.json({ message: 'Student and authentication profiles deleted successfully.' });
  } catch (err) {
    console.error('Delete student error:', err);
    return res.status(500).json({ error: 'Failed to delete student.' });
  }
};
