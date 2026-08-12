const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./database');
const apiRouter = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Bind REST API Router
app.use('/api', apiRouter);

// Serve static React client files
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Catch-all route to serve the React application from the backend port
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

// Database Seeding Logic
async function seedDatabase() {
  try {
    // 1. Check & Seed Departments
    const deptCount = await db.get('SELECT COUNT(*) AS count FROM Departments');
    if (deptCount.count === 0) {
      console.log('Seeding departments...');
      await db.run("INSERT INTO Departments (name) VALUES ('Computer Science & Engineering')");
      await db.run("INSERT INTO Departments (name) VALUES ('Electrical & Electronics Engineering')");
      await db.run("INSERT INTO Departments (name) VALUES ('Mechanical Engineering')");
    }

    const depts = await db.all('SELECT * FROM Departments');
    const cseId = depts.find(d => d.name.includes('Computer')).dept_id;
    const eeeId = depts.find(d => d.name.includes('Electrical')).dept_id;
    const mechId = depts.find(d => d.name.includes('Mechanical')).dept_id;

    // 2. Check & Seed Faculty
    const facultyCount = await db.get('SELECT COUNT(*) AS count FROM Faculty');
    if (facultyCount.count === 0) {
      console.log('Seeding faculty...');
      const passHash = await bcrypt.hash('teacher123', 10);
      
      const f1 = await db.run('INSERT INTO Faculty (name, dept_id, email, password) VALUES (?, ?, ?, ?)', 
        ['Prof. Alan Turing', cseId, 'turing@college.edu', passHash]);
      const f2 = await db.run('INSERT INTO Faculty (name, dept_id, email, password) VALUES (?, ?, ?, ?)', 
        ['Prof. Nikola Tesla', eeeId, 'tesla@college.edu', passHash]);
      const f3 = await db.run('INSERT INTO Faculty (name, dept_id, email, password) VALUES (?, ?, ?, ?)', 
        ['Prof. James Watt', mechId, 'watt@college.edu', passHash]);

      // Seed central login profiles
      await db.run('INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)', ['Faculty', f1.id, 'turing@college.edu', passHash]);
      await db.run('INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)', ['Faculty', f2.id, 'tesla@college.edu', passHash]);
      await db.run('INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)', ['Faculty', f3.id, 'watt@college.edu', passHash]);
    }

    const faculty = await db.all('SELECT * FROM Faculty');
    const turingId = faculty.find(f => f.name.includes('Turing')).faculty_id;
    const teslaId = faculty.find(f => f.name.includes('Tesla')).faculty_id;
    const wattId = faculty.find(f => f.name.includes('Watt')).faculty_id;

    // 3. Check & Seed Courses
    const courseCount = await db.get('SELECT COUNT(*) AS count FROM Courses');
    if (courseCount.count === 0) {
      console.log('Seeding courses...');
      await db.run('INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
        ['Data Structures & Algorithms', cseId, 3, 4, turingId]);
      await db.run('INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
        ['Database Systems', cseId, 3, 3, turingId]);
      await db.run('INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
        ['Basic Electronics', eeeId, 1, 3, teslaId]);
      await db.run('INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
        ['Thermodynamics', mechId, 4, 4, wattId]);
      await db.run('INSERT INTO Courses (name, dept_id, semester, credits, faculty_id) VALUES (?, ?, ?, ?, ?)',
        ['Linear Algebra & Calculus', cseId, 1, 4, turingId]);
    }

    const courses = await db.all('SELECT * FROM Courses');

    // 4. Check & Seed Admin User Account
    const adminUser = await db.get("SELECT * FROM Users WHERE role = 'Admin'");
    if (!adminUser) {
      console.log('Seeding admin user...');
      const adminHash = await bcrypt.hash('adminpassword', 10);
      await db.run('INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)',
        ['Admin', null, 'admin@college.edu', adminHash]);
    }

    // 5. Check & Seed Students & Marks (25 Students)
    const studentCount = await db.get('SELECT COUNT(*) AS count FROM Students');
    if (studentCount.count === 0) {
      console.log('Seeding 25 student profiles and marks...');
      const defaultStudentHash = await bcrypt.hash('student123', 10);

      const firstNames = ['John', 'Emily', 'Michael', 'Jessica', 'David', 'Sarah', 'James', 'Ashley', 'Robert', 'Megan', 'Daniel', 'Amanda', 'William', 'Elizabeth', 'Joseph', 'Stephanie', 'Charles', 'Heather', 'Thomas', 'Nicole', 'Matthew', 'Amber', 'George', 'Rachel', 'Edward'];
      const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson', 'Martinez', 'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin', 'Jackson', 'Thompson', 'White', 'Lopez', 'Lee', 'Gonzalez', 'Harris', 'Clark'];
      
      const sIds = [];

      for (let i = 0; i < 25; i++) {
        const name = `${firstNames[i]} ${lastNames[i]}`;
        const enrollmentNo = `ENR2026${String(i + 1).padStart(3, '0')}`;
        
        // Distribute student departments and semesters
        let deptId = cseId;
        if (i % 3 === 1) deptId = eeeId;
        if (i % 3 === 2) deptId = mechId;
        
        const semester = (i % 4) + 1; // Semesters 1 to 4
        const email = `${firstNames[i].toLowerCase()}.${lastNames[i].toLowerCase()}@college.edu`;

        const sResult = await db.run(
          'INSERT INTO Students (name, enrollment_no, dept_id, semester, email, password) VALUES (?, ?, ?, ?, ?, ?)',
          [name, enrollmentNo, deptId, semester, email, defaultStudentHash]
        );
        sIds.push({ id: sResult.id, deptId, semester });

        // Add corresponding credentials record in Users table
        await db.run(
          'INSERT INTO Users (role, linked_id, email, password_hash) VALUES (?, ?, ?, ?)',
          ['Student', sResult.id, email, defaultStudentHash]
        );
      }

      // 6. Seed Realistic Marks per Student
      for (const student of sIds) {
        // Find matching courses for the student's department and semester
        const eligibleCourses = courses.filter(c => c.dept_id === student.deptId && c.semester === student.semester);
        
        for (const course of eligibleCourses) {
          // Generate realistic grade distributions
          const attendance = parseFloat((80 + Math.random() * 20).toFixed(1)); // 80 - 100%
          const internals = parseFloat((18 + Math.random() * 11).toFixed(1)); // 18 - 29 (out of 30)
          const externals = parseFloat((40 + Math.random() * 28).toFixed(1)); // 40 - 68 (out of 70)
          
          await db.run(
            `INSERT INTO Marks (student_id, course_id, internal_marks, external_marks, attendance_percent, semester, exam_year) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [student.id, course.course_id, internals, externals, attendance, student.semester, 2026]
          );
        }

        // Also seed semester 1 basic electronics marks for cse/eee students if they are in sem 3
        if (student.semester === 3) {
          const eCourse = courses.find(c => c.name.includes('Basic Electronics'));
          if (eCourse) {
            const attendance = parseFloat((75 + Math.random() * 24).toFixed(1));
            const internals = parseFloat((15 + Math.random() * 14).toFixed(1));
            const externals = parseFloat((30 + Math.random() * 38).toFixed(1));
            await db.run(
              `INSERT INTO Marks (student_id, course_id, internal_marks, external_marks, attendance_percent, semester, exam_year) 
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [student.id, eCourse.course_id, internals, externals, attendance, 1, 2025]
            );
          }
        }
      }
    }
  } catch (err) {
    console.error('Error during database seed execution:', err.message);
  }
}

// Start Server
app.listen(PORT, async () => {
  console.log(`Unified Backend Server running on http://localhost:${PORT}`);
  // Let the database load, run schema script, and then seed initial dataset
  setTimeout(async () => {
    await seedDatabase();
  }, 1000);
});
