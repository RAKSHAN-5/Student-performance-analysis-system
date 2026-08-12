const db = require('../database');

// 1. Student-specific Analytics (Trends, Attendance vs Marks, Threshold Notifications)
exports.getStudentAnalytics = async (req, res) => {
  const { id } = req.params;

  try {
    if (req.user.role === 'Student' && req.user.linkedId !== parseInt(id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Fetch marks history for trends & correlation
    const marks = await db.all(
      `SELECT m.*, c.name AS course_name, c.credits 
       FROM Marks m 
       JOIN Courses c ON m.course_id = c.course_id 
       WHERE m.student_id = ? 
       ORDER BY m.semester ASC`,
      [id]
    );

    const student = await db.get('SELECT name, semester FROM Students WHERE student_id = ?', [id]);
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    // Calculate dynamic trends and correlations
    const semesterTrends = {};
    const attendancePerformanceMap = [];
    const notifications = [];

    let totalPoints = 0;
    let totalCredits = 0;
    let totalAttendance = 0;
    let marksCount = 0;

    marks.forEach(m => {
      const score = m.internal_marks + m.external_marks;
      const gp = score >= 40 ? (score >= 90 ? 10 : Math.floor(score / 10) + 1) : 0;
      
      // Semester group
      if (!semesterTrends[m.semester]) {
        semesterTrends[m.semester] = { points: 0, credits: 0 };
      }
      semesterTrends[m.semester].points += gp * m.credits;
      semesterTrends[m.semester].credits += m.credits;

      attendancePerformanceMap.push({
        course: m.course_name,
        attendance: m.attendance_percent,
        score: score
      });

      totalPoints += gp * m.credits;
      totalCredits += m.credits;
      totalAttendance += m.attendance_percent;
      marksCount++;

      // Subject alert
      if (score < 40) {
        notifications.push(`Alert: You scored below passing grade in ${m.course_name} (${score}%) in Semester ${m.semester}.`);
      }
      if (m.attendance_percent < 75.0) {
        notifications.push(`Warning: Attendance in ${m.course_name} is ${m.attendance_percent}%, which is below the 75% threshold.`);
      }
    });

    const formattedTrends = Object.keys(semesterTrends).map(sem => ({
      semester: `Sem ${sem}`,
      gpa: parseFloat((semesterTrends[sem].points / semesterTrends[sem].credits).toFixed(2))
    }));

    const avgCGPA = totalCredits > 0 ? parseFloat((totalPoints / totalCredits).toFixed(2)) : 0;
    const avgAttendance = marksCount > 0 ? parseFloat((totalAttendance / marksCount).toFixed(2)) : 100;

    if (avgCGPA > 0 && avgCGPA < 5.0) {
      notifications.push(`Academic Advisory: Your Cumulative CGPA (${avgCGPA}) is below the institutional threshold of 5.0.`);
    }

    return res.json({
      student_id: parseInt(id),
      student_name: student.name,
      cgpa: avgCGPA,
      average_attendance: avgAttendance,
      trends: formattedTrends,
      correlation: attendancePerformanceMap,
      notifications
    });
  } catch (err) {
    console.error('Student analytics error:', err);
    return res.status(500).json({ error: 'Failed to retrieve student analytics.' });
  }
};

// 2. Course-specific Analytics (Avg marks, top performers, at-risk lists)
exports.getCourseAnalytics = async (req, res) => {
  const { id } = req.params;

  try {
    const course = await db.get('SELECT * FROM Courses WHERE course_id = ?', [id]);
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    // Retrieve stats
    const stats = await db.get(
      `SELECT 
         AVG(internal_marks + external_marks) AS avg_score,
         MAX(internal_marks + external_marks) AS max_score,
         MIN(internal_marks + external_marks) AS min_score,
         AVG(attendance_percent) AS avg_attendance
       FROM Marks 
       WHERE course_id = ?`,
      [id]
    );

    // At-Risk list (Marks < 40 or Attendance < 75%)
    const atRiskStudents = await db.all(
      `SELECT s.student_id, s.name, s.enrollment_no, (m.internal_marks + m.external_marks) AS total_score, m.attendance_percent
       FROM Marks m
       JOIN Students s ON m.student_id = s.student_id
       WHERE m.course_id = ? AND ((m.internal_marks + m.external_marks) < 40 OR m.attendance_percent < 75.0)
       ORDER BY total_score ASC`,
      [id]
    );

    // Top Performers list
    const topPerformers = await db.all(
      `SELECT s.student_id, s.name, s.enrollment_no, (m.internal_marks + m.external_marks) AS total_score
       FROM Marks m
       JOIN Students s ON m.student_id = s.student_id
       WHERE m.course_id = ?
       ORDER BY total_score DESC LIMIT 5`,
      [id]
    );

    return res.json({
      course_id: parseInt(id),
      course_name: course.name,
      semester: course.semester,
      credits: course.credits,
      averages: {
        average_score: stats.avg_score ? parseFloat(stats.avg_score.toFixed(2)) : 0,
        highest_score: stats.max_score || 0,
        lowest_score: stats.min_score || 0,
        average_attendance: stats.avg_attendance ? parseFloat(stats.avg_attendance.toFixed(2)) : 0
      },
      top_performers: topPerformers,
      at_risk: atRiskStudents
    });
  } catch (err) {
    console.error('Course analytics error:', err);
    return res.status(500).json({ error: 'Failed to retrieve course analytics.' });
  }
};

// 3. Department-specific Analytics (Comparisons across streams)
exports.getDepartmentAnalytics = async (req, res) => {
  const { id } = req.params;

  try {
    const dept = await db.get('SELECT * FROM Departments WHERE dept_id = ?', [id]);
    if (!dept) {
      return res.status(404).json({ error: 'Department not found.' });
    }

    // Get average score & attendance per course in this department
    const courseStats = await db.all(
      `SELECT c.course_id, c.name AS course_name, c.semester,
              AVG(m.internal_marks + m.external_marks) AS avg_score,
              AVG(m.attendance_percent) AS avg_attendance
       FROM Courses c
       LEFT JOIN Marks m ON c.course_id = m.course_id
       WHERE c.dept_id = ?
       GROUP BY c.course_id
       ORDER BY c.semester ASC`,
      [id]
    );

    // Compare pass rate per semester
    const semStats = await db.all(
      `SELECT m.semester,
              COUNT(m.mark_id) AS total_entries,
              SUM(CASE WHEN (m.internal_marks + m.external_marks) >= 40 THEN 1 ELSE 0 END) * 100.0 / COUNT(m.mark_id) AS pass_rate
       FROM Marks m
       JOIN Students s ON m.student_id = s.student_id
       WHERE s.dept_id = ?
       GROUP BY m.semester`,
      [id]
    );

    // Compare with overall college averages
    const collegeAvg = await db.get('SELECT AVG(internal_marks + external_marks) AS score, AVG(attendance_percent) AS att FROM Marks');

    return res.json({
      dept_id: parseInt(id),
      department_name: dept.name,
      course_performance: courseStats.map(cs => ({
        course_id: cs.course_id,
        name: cs.course_name,
        semester: cs.semester,
        average_score: cs.avg_score ? parseFloat(cs.avg_score.toFixed(2)) : 0,
        average_attendance: cs.avg_attendance ? parseFloat(cs.avg_attendance.toFixed(2)) : 0
      })),
      semester_pass_rates: semStats.map(ss => ({
        semester: `Sem ${ss.semester}`,
        pass_rate: ss.pass_rate ? parseFloat(ss.pass_rate.toFixed(1)) : 0
      })),
      college_comparison: {
        department_average_score: courseStats.reduce((sum, c) => sum + (c.avg_score || 0), 0) / (courseStats.length || 1),
        college_average_score: collegeAvg.score ? parseFloat(collegeAvg.score.toFixed(2)) : 0
      }
    });
  } catch (err) {
    console.error('Department analytics error:', err);
    return res.status(500).json({ error: 'Failed to retrieve department analytics.' });
  }
};
