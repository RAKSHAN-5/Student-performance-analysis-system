-- =====================================================================
-- SQL Database Schema for Student Performance Analysis System
-- Compatible with MySQL / PostgreSQL / SQLite
-- =====================================================================

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS Departments (
    dept_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- 2. Students Table
CREATE TABLE IF NOT EXISTS Students (
    student_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    enrollment_no VARCHAR(50) NOT NULL UNIQUE,
    dept_id INTEGER NOT NULL,
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE RESTRICT
);

-- 3. Faculty Table
CREATE TABLE IF NOT EXISTS Faculty (
    faculty_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    dept_id INTEGER NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE RESTRICT
);

-- 4. Courses Table
CREATE TABLE IF NOT EXISTS Courses (
    course_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    dept_id INTEGER NOT NULL,
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    credits INTEGER NOT NULL CHECK (credits > 0),
    faculty_id INTEGER NOT NULL,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE CASCADE,
    FOREIGN KEY (faculty_id) REFERENCES Faculty(faculty_id) ON DELETE CASCADE
);

-- 5. Marks Table
CREATE TABLE IF NOT EXISTS Marks (
    mark_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    internal_marks REAL NOT NULL CHECK (internal_marks BETWEEN 0.0 AND 30.0),
    external_marks REAL NOT NULL CHECK (external_marks BETWEEN 0.0 AND 70.0),
    attendance_percent REAL NOT NULL CHECK (attendance_percent BETWEEN 0.0 AND 100.0),
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    exam_year INTEGER NOT NULL CHECK (exam_year >= 2020),
    FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES Courses(course_id) ON DELETE CASCADE,
    UNIQUE(student_id, course_id, exam_year) -- A student has only one mark entry per course in a given year
);

-- 6. Users Table (Central Auth Routing Table)
CREATE TABLE IF NOT EXISTS Users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    role VARCHAR(20) NOT NULL CHECK (role IN ('Admin', 'Faculty', 'Student')),
    linked_id INTEGER, -- Refers to student_id or faculty_id; NULL for Admin
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- Indexes for performance optimization on common search/filter paths
CREATE INDEX IF NOT EXISTS idx_students_dept ON Students(dept_id);
CREATE INDEX IF NOT EXISTS idx_students_semester ON Students(semester);
CREATE INDEX IF NOT EXISTS idx_courses_dept ON Courses(dept_id);
CREATE INDEX IF NOT EXISTS idx_marks_student ON Marks(student_id);
CREATE INDEX IF NOT EXISTS idx_marks_course ON Marks(course_id);
