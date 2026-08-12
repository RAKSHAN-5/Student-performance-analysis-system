const db = require('../database');

exports.getCourses = async (req, res) => {
  try {
    const { semester, deptId, facultyId } = req.query;

    let queryStr = `
      SELECT c.*, d.name AS department_name, f.name AS faculty_name
      FROM Courses c
      JOIN Departments d ON c.dept_id = d.dept_id
      JOIN Faculty f ON c.faculty_id = f.faculty_id
      WHERE 1=1
    `;
    const params = [];

    if (semester) {
      queryStr += ` AND c.semester = ?`;
      params.push(semester);
    }
    if (deptId) {
      queryStr += ` AND c.dept_id = ?`;
      params.push(deptId);
    }
    if (facultyId) {
      queryStr += ` AND c.faculty_id = ?`;
      params.push(facultyId);
    }

    queryStr += ` ORDER BY c.semester ASC, c.name ASC`;
    const courses = await db.all(queryStr, params);

    return res.json(courses);
  } catch (err) {
    console.error('Fetch courses error:', err);
    return res.status(500).json({ error: 'Failed to fetch courses.' });
  }
};

exports.createCourse = async (req, res) => {
  const { name, deptId, semester, credits, facultyId } = req.body;

  if (!name || !deptId || !semester || !credits || !facultyId) {
    return res.status(400).json({ error: 'Name, deptId, semester, credits, and facultyId are required.' });
  }

  try {
    const result = await db.run(
      'INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
      [name, deptId, semester, credits, facultyId]
    );

    return res.status(201).json({
      message: 'Course created successfully.',
      courseId: result.id
    });
  } catch (err) {
    console.error('Create course error:', err);
    return res.status(500).json({ error: 'Failed to create course.' });
  }
};

exports.updateCourse = async (req, res) => {
  const { id } = req.params;
  const { name, deptId, semester, credits, facultyId } = req.body;

  try {
    const course = await db.get('SELECT * FROM Courses WHERE course_id = ?', [id]);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const finalName = name || course.name;
    const finalDept = deptId || course.dept_id;
    const finalSem = semester || course.semester;
    const finalCredits = credits || course.credits;
    const finalFaculty = facultyId || course.faculty_id;

    await db.run(
      'UPDATE Courses SET name = ?, dept_id = ?, semester = ?, credits = ?, faculty_id = ? WHERE course_id = ?',
      [finalName, finalDept, finalSem, finalCredits, finalFaculty, id]
    );

    return res.json({ message: 'Course updated successfully.' });
  } catch (err) {
    console.error('Update course error:', err);
    return res.status(500).json({ error: 'Failed to update course.' });
  }
};

exports.deleteCourse = async (req, res) => {
  const { id } = req.params;

  try {
    const course = await db.get('SELECT * FROM Courses WHERE course_id = ?', [id]);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    await db.run('DELETE FROM Courses WHERE course_id = ?', [id]);
    return res.json({ message: 'Course deleted successfully.' });
  } catch (err) {
    console.error('Delete course error:', err);
    return res.status(500).json({ error: 'Failed to delete course.' });
  }
};
