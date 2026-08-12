const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const studentController = require('../controllers/studentController');
const courseController = require('../controllers/courseController');
const marksController = require('../controllers/marksController');
const analyticsController = require('../controllers/analyticsController');
const reportController = require('../controllers/reportController');

const { authenticateToken, requireRole } = require('../middleware/auth');

// --- AUTHENTICATION ---
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateToken, authController.getMe);

// --- STUDENTS CRUD ---
router.get('/students', authenticateToken, studentController.getStudents);
router.post('/students', authenticateToken, requireRole(['Admin']), studentController.createStudent);
router.put('/students/:id', authenticateToken, requireRole(['Admin', 'Student']), studentController.updateStudent);
router.delete('/students/:id', authenticateToken, requireRole(['Admin']), studentController.deleteStudent);

// --- COURSES CRUD ---
router.get('/courses', authenticateToken, courseController.getCourses);
router.post('/courses', authenticateToken, requireRole(['Admin']), courseController.createCourse);
router.put('/courses/:id', authenticateToken, requireRole(['Admin']), courseController.updateCourse);
router.delete('/courses/:id', authenticateToken, requireRole(['Admin']), courseController.deleteCourse);

// --- MARKS CRUD & GPA ---
router.get('/marks', authenticateToken, marksController.getMarks);
router.post('/marks', authenticateToken, requireRole(['Admin', 'Faculty']), marksController.upsertMark);
router.get('/marks/gpa/:id', authenticateToken, marksController.getStudentGPA);

// --- PERFORMANCE ANALYTICS ---
router.get('/analytics/student/:id', authenticateToken, analyticsController.getStudentAnalytics);
router.get('/analytics/course/:id', authenticateToken, analyticsController.getCourseAnalytics);
router.get('/analytics/department/:id', authenticateToken, analyticsController.getDepartmentAnalytics);

// --- DEPARTMENTS & FACULTY LOOKUP ---
router.get('/departments', authenticateToken, async (req, res) => {
  try {
    const db = require('../database');
    const depts = await db.all('SELECT * FROM Departments ORDER BY name ASC');
    res.json(depts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch departments.' });
  }
});

router.get('/faculty', authenticateToken, async (req, res) => {
  try {
    const db = require('../database');
    const faculty = await db.all('SELECT f.*, d.name AS department_name FROM Faculty f JOIN Departments d ON f.dept_id = d.dept_id ORDER BY f.name ASC');
    res.json(faculty);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch faculty list.' });
  }
});

module.exports = router;
