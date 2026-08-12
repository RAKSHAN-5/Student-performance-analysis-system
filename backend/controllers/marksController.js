const db = require('../database');

// Helper to convert marks (0-100) to standard 10-point GPA scale
function getGradePoints(marks) {
  if (marks >= 90) return 10.0;
  if (marks >= 80) return 9.0;
  if (marks >= 70) return 8.0;
  if (marks >= 60) return 7.0;
  if (marks >= 50) return 6.0;
  if (marks >= 40) return 5.0;
  return 0.0; // Fail
}

// Helper to get grade letter
function getGradeLetter(marks) {
  if (marks >= 90) return 'O';
  if (marks >= 80) return 'A+';
  if (marks >= 70) return 'A';
  if (marks >= 60) return 'B+';
  if (marks >= 50) return 'B';
  if (marks >= 40) return 'C';
  return 'F';
}

exports.getMarks = async (req, res) => {
  try {
    const { role, linkedId } = req.user;
    const { studentId, courseId, semester, examYear } = req.query;

    let queryStr = `
      SELECT m.*, s.name AS student_name, s.enrollment_no, c.name AS course_name, c.credits, d.name AS department_name
      FROM Marks m
      JOIN Students s ON m.student_id = s.student_id
      JOIN Courses c ON m.course_id = c.course_id
      JOIN Departments d ON s.dept_id = d.dept_id
      WHERE 1=1
    `;
    const params = [];

    // Filter by Role Authorization
    if (role === 'Student') {
      queryStr += ` AND m.student_id = ?`;
      params.push(linkedId);
    } else if (role === 'Faculty') {
      // Faculty can view marks of courses they teach
      queryStr += ` AND c.faculty_id = ?`;
      params.push(linkedId);
    }

    // Optional query filters
    if (studentId) {
      queryStr += ` AND m.student_id = ?`;
      params.push(studentId);
    }
    if (courseId) {
      queryStr += ` AND m.course_id = ?`;
      params.push(courseId);
    }
    if (semester) {
      queryStr += ` AND m.semester = ?`;
      params.push(semester);
    }
    if (examYear) {
      queryStr += ` AND m.exam_year = ?`;
      params.push(examYear);
    }

    queryStr += ` ORDER BY m.exam_year DESC, m.semester DESC, s.name ASC`;
    const marksData = await db.all(queryStr, params);

    // Compute grades dynamically for frontend usage
    const formattedMarks = marksData.map(m => {
      const total = m.internal_marks + m.external_marks;
      return {
        ...m,
        total_marks: total,
        grade_letter: getGradeLetter(total),
        grade_points: getGradePoints(total)
      };
    });

    return res.json(formattedMarks);
  } catch (err) {
    console.error('Fetch marks error:', err);
    return res.status(500).json({ error: 'Failed to fetch marks.' });
  }
};

exports.upsertMark = async (req, res) => {
  const { studentId, courseId, internalMarks, externalMarks, attendancePercent, semester, examYear } = req.body;

  if (!studentId || !courseId || internalMarks === undefined || externalMarks === undefined || attendancePercent === undefined || !semester || !examYear) {
    return res.status(400).json({ error: 'All mark fields, semester, and exam year are required.' });
  }

  // Range validation
  const intVal = parseFloat(internalMarks);
  const extVal = parseFloat(externalMarks);
  const attVal = parseFloat(attendancePercent);
  const semVal = parseInt(semester);
  const yearVal = parseInt(examYear);

  if (intVal < 0 || intVal > 30 || extVal < 0 || extVal > 70 || attVal < 0 || attVal > 100) {
    return res.status(400).json({ error: 'Values out of valid range: Internals (0-30), Externals (0-70), Attendance (0-100).' });
  }

  try {
    // Check faculty authorization if user role is Faculty
    if (req.user.role === 'Faculty') {
      const course = await db.get('SELECT faculty_id FROM Courses WHERE course_id = ?', [courseId]);
      if (!course || course.faculty_id !== req.user.linkedId) {
        return res.status(403).json({ error: 'You are only authorized to manage marks for courses you teach.' });
      }
    }

    // Check if entry already exists to update, else insert
    const existing = await db.get(
      'SELECT mark_id FROM Marks WHERE student_id = ? AND course_id = ? AND exam_year = ?',
      [studentId, courseId, yearVal]
    );

    if (existing) {
      await db.run(
        `UPDATE Marks 
         SET internal_marks = ?, external_marks = ?, attendance_percent = ?, semester = ? 
         WHERE mark_id = ?`,
        [intVal, extVal, attVal, semVal, existing.mark_id]
      );
      return res.json({ message: 'Marks updated successfully.', markId: existing.mark_id });
    } else {
      const insertResult = await db.run(
        `INSERT INTO Marks (student_id, course_id, internal_marks, external_marks, attendance_percent, semester, exam_year) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [studentId, courseId, intVal, extVal, attVal, semVal, yearVal]
      );
      return res.status(201).json({ message: 'Marks recorded successfully.', markId: insertResult.id });
    }
  } catch (err) {
    console.error('Upsert marks error:', err);
    return res.status(500).json({ error: 'Failed to record marks.' });
  }
};

// Calculate GPA per semester and overall CGPA
exports.getStudentGPA = async (req, res) => {
  const { id } = req.params;

  try {
    // Authorization: Student can only view their own GPA/CGPA
    if (req.user.role === 'Student' && req.user.linkedId !== parseInt(id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Fetch all marks for student
    const marksData = await db.all(
      `SELECT m.*, c.credits, c.name AS course_name 
       FROM Marks m 
       JOIN Courses c ON m.course_id = c.course_id 
       WHERE m.student_id = ?`,
      [id]
    );

    if (marksData.length === 0) {
      return res.json({ gpa_per_semester: {}, cgpa: 0 });
    }

    const semDataMap = {}; // Group credits & points by semester

    marksData.forEach(m => {
      const total = m.internal_marks + m.external_marks;
      const gp = getGradePoints(total);
      const sem = m.semester;
      const credits = m.credits;

      if (!semDataMap[sem]) {
        semDataMap[sem] = { totalPoints: 0, totalCredits: 0 };
      }
      semDataMap[sem].totalPoints += gp * credits;
      semDataMap[sem].totalCredits += credits;
    });

    const gpa_per_semester = {};
    let totalCgpaPoints = 0;
    let totalCgpaCredits = 0;

    Object.keys(semDataMap).forEach(sem => {
      const gpa = semDataMap[sem].totalPoints / semDataMap[sem].totalCredits;
      gpa_per_semester[sem] = parseFloat(gpa.toFixed(2));

      totalCgpaPoints += semDataMap[sem].totalPoints;
      totalCgpaCredits += semDataMap[sem].totalCredits;
    });

    const cgpa = totalCgpaCredits > 0 ? parseFloat((totalCgpaPoints / totalCgpaCredits).toFixed(2)) : 0;

    return res.json({
      student_id: parseInt(id),
      gpa_per_semester,
      cgpa
    });
  } catch (err) {
    console.error('Calculate GPA error:', err);
    return res.status(500).json({ error: 'Failed to calculate academic GPA/CGPA.' });
  }
};
