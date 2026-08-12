const db = require('../database');

exports.exportClassReport = async (req, res) => {
  const { deptId, semester, courseId, studentId } = req.query;

  try {
    let queryStr = `
      SELECT s.enrollment_no, s.name AS student_name, d.name AS department_name, 
             c.name AS course_name, m.internal_marks, m.external_marks, 
             (m.internal_marks + m.external_marks) AS total_marks, m.attendance_percent
      FROM Marks m
      JOIN Students s ON m.student_id = s.student_id
      JOIN Courses c ON m.course_id = c.course_id
      JOIN Departments d ON s.dept_id = d.dept_id
      WHERE 1=1
    `;
    const params = [];

    if (studentId) {
      queryStr += ` AND s.student_id = ?`;
      params.push(studentId);
    }
    if (deptId) {
      queryStr += ` AND s.dept_id = ?`;
      params.push(deptId);
    }
    if (semester) {
      queryStr += ` AND s.semester = ?`;
      params.push(semester);
    }
    if (courseId) {
      queryStr += ` AND m.course_id = ?`;
      params.push(courseId);
    }

    queryStr += ` ORDER BY s.enrollment_no ASC`;
    const data = await db.all(queryStr, params);

    // Build CSV Content
    let csvContent = 'Enrollment No,Student Name,Department,Course,Internal Marks (30),External Marks (70),Total Marks (100),Attendance %\n';
    
    data.forEach(row => {
      csvContent += `"${row.enrollment_no}","${row.student_name}","${row.department_name}","${row.course_name}",${row.internal_marks},${row.external_marks},${row.total_marks},${row.attendance_percent}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="academic_report.csv"');
    return res.status(200).send(csvContent);
  } catch (err) {
    console.error('Report export error:', err);
    return res.status(500).json({ error: 'Failed to generate CSV export report.' });
  }
};
