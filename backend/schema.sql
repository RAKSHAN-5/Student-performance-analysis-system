-- SQL schema for College Student Performance Analysis System

CREATE TABLE IF NOT EXISTS Users (
    UserID INTEGER PRIMARY KEY AUTOINCREMENT,
    Username TEXT UNIQUE NOT NULL,
    PasswordHash TEXT NOT NULL,
    Role TEXT NOT NULL CHECK (Role IN ('Admin', 'Teacher', 'Student'))
);

CREATE TABLE IF NOT EXISTS Students (
    StudentID INTEGER PRIMARY KEY AUTOINCREMENT,
    UserID INTEGER UNIQUE,
    FullName TEXT NOT NULL,
    CollegeType TEXT NOT NULL DEFAULT 'Engineering & Technology College',
    Department TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    Semester TEXT NOT NULL DEFAULT 'Semester 3',
    EnrollmentDate TEXT NOT NULL,
    Class TEXT NOT NULL DEFAULT 'B.Tech CSE',
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS Subjects (
    SubjectID INTEGER PRIMARY KEY AUTOINCREMENT,
    SubjectName TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS Scores (
    ScoreID INTEGER PRIMARY KEY AUTOINCREMENT,
    StudentID INTEGER NOT NULL,
    SubjectID INTEGER NOT NULL,
    MarksObtained REAL NOT NULL,
    TotalMarks REAL NOT NULL,
    ExamDate TEXT NOT NULL,
    FOREIGN KEY (StudentID) REFERENCES Students(StudentID) ON DELETE CASCADE,
    FOREIGN KEY (SubjectID) REFERENCES Subjects(SubjectID) ON DELETE CASCADE
);

-- Seed initial college subjects
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Data Structures & Algorithms');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Database Management Systems');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Machine Learning');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Operating Systems');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Digital Logic Design');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Linear Algebra & Calculus');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Financial Accounting');
INSERT OR IGNORE INTO Subjects (SubjectName) VALUES ('Business Analytics');

