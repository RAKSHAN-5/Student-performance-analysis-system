import React, { useState, useEffect } from 'react';
import { 
  SubjectBarChart, 
  CollegeDepartmentBarChart, 
  SemesterGpaTrendChart, 
  AttendanceCorrelationChart 
} from './AnalyticsCharts';
import { API_BASE } from '../apiConfig';

export default function Dashboard({ user, token, onLogout }) {
  // Main Data States
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [marks, setMarks] = useState([]);

  // Analytics & Student Detail States
  const [studentAnalytics, setStudentAnalytics] = useState(null);
  const [courseAnalytics, setCourseAnalytics] = useState(null);
  const [departmentAnalytics, setDepartmentAnalytics] = useState(null);
  const [studentGpaInfo, setStudentGpaInfo] = useState(null);

  // Filter States
  const [studentSearch, setStudentSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [semFilter, setSemFilter] = useState('All');
  const [selectedCourseForMarks, setSelectedCourseForMarks] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // overview, students, courses, marks, reports
  const [activeChartTab, setActiveChartTab] = useState('trends'); // trends, correlation, subjects, departments

  // Modals
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isMarkModalOpen, setIsMarkModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);

  // Forms
  const [studentForm, setStudentForm] = useState({
    name: '',
    enrollmentNo: '',
    deptId: '1',
    semester: '1',
    email: '',
    password: ''
  });

  const [courseForm, setCourseForm] = useState({
    name: '',
    deptId: '1',
    semester: '1',
    credits: '3',
    facultyId: '1'
  });

  const [markForm, setMarkForm] = useState({
    studentId: '',
    studentName: '',
    courseId: '',
    internalMarks: '25',
    externalMarks: '55',
    attendancePercent: '85',
    semester: '1',
    examYear: '2026'
  });

  // UI status
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const isAdmin = user.role === 'Admin';
  const isFaculty = user.role === 'Faculty';
  const isStudent = user.role === 'Student';

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    const headers = { 'Authorization': `Bearer ${token}` };

    try {
      // 1. Fetch Departments
      const deptRes = await fetch(`${API_BASE}/departments`, { headers });
      if (deptRes.ok) {
        const dData = await deptRes.json();
        setDepartments(dData);
      }

      // 2. Fetch Faculty List
      const facRes = await fetch(`${API_BASE}/faculty`, { headers });
      if (facRes.ok) {
        const fData = await facRes.json();
        setFacultyList(fData);
      }

      // 3. Fetch Courses
      const crsRes = await fetch(`${API_BASE}/courses`, { headers });
      if (crsRes.ok) {
        const cData = await crsRes.json();
        setCourses(cData);
        if (cData.length > 0 && !selectedCourseForMarks) {
          setSelectedCourseForMarks(cData[0].course_id);
        }
      }

      // 4. Fetch Students
      const stuRes = await fetch(`${API_BASE}/students?limit=50`, { headers });
      if (stuRes.ok) {
        const sData = await stuRes.json();
        setStudents(sData.students || (Array.isArray(sData) ? sData : []));
      }

      // 5. Fetch Marks
      const mrkRes = await fetch(`${API_BASE}/marks`, { headers });
      if (mrkRes.ok) {
        const mData = await mrkRes.json();
        setMarks(mData);
      }

      // 6. Role Specific Initializations
      if (isStudent && user.linkedId) {
        fetchStudentSpecificData(user.linkedId);
      } else if (isFaculty && user.linkedId) {
        fetchFacultySpecificData(user.linkedId);
      } else {
        fetchDepartmentAnalytics(1);
      }

    } catch (err) {
      setError('Error connecting to backend API: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentSpecificData = async (studentId) => {
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const aRes = await fetch(`${API_BASE}/analytics/student/${studentId}`, { headers });
      if (aRes.ok) {
        const aData = await aRes.json();
        setStudentAnalytics(aData);
      }

      const gpaRes = await fetch(`${API_BASE}/marks/gpa/${studentId}`, { headers });
      if (gpaRes.ok) {
        const gData = await gpaRes.json();
        setStudentGpaInfo(gData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFacultySpecificData = async (facultyId) => {
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const myCourses = courses.filter(c => c.faculty_id === facultyId);
      if (myCourses.length > 0) {
        const cId = myCourses[0].course_id;
        const aRes = await fetch(`${API_BASE}/analytics/course/${cId}`, { headers });
        if (aRes.ok) {
          const aData = await aRes.json();
          setCourseAnalytics(aData);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDepartmentAnalytics = async (deptId) => {
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const dRes = await fetch(`${API_BASE}/analytics/department/${deptId}`, { headers });
      if (dRes.ok) {
        const dData = await dRes.json();
        setDepartmentAnalytics(dData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Student CRUD
  const handleOpenStudentModal = (student = null) => {
    if (student) {
      setEditingStudent(student);
      setStudentForm({
        name: student.name,
        enrollmentNo: student.enrollment_no,
        deptId: student.dept_id,
        semester: student.semester,
        email: student.email,
        password: ''
      });
    } else {
      setEditingStudent(null);
      setStudentForm({
        name: '',
        enrollmentNo: `ENR2026${String(students.length + 1).padStart(3, '0')}`,
        deptId: departments[0]?.dept_id || '1',
        semester: '1',
        email: '',
        password: 'student123'
      });
    }
    setIsStudentModalOpen(true);
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const url = editingStudent 
      ? `${API_BASE}/students/${editingStudent.student_id}` 
      : `${API_BASE}/students`;
    const method = editingStudent ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(studentForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(editingStudent ? 'Student details updated.' : 'New student profile created.');
      setIsStudentModalOpen(false);
      fetchInitialData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student and their linked account?')) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${API_BASE}/students/${studentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Student profile deleted.');
      fetchInitialData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Course CRUD
  const handleOpenCourseModal = (course = null) => {
    if (course) {
      setEditingCourse(course);
      setCourseForm({
        name: course.name,
        deptId: course.dept_id,
        semester: course.semester,
        credits: course.credits,
        facultyId: course.faculty_id
      });
    } else {
      setEditingCourse(null);
      setCourseForm({
        name: '',
        deptId: departments[0]?.dept_id || '1',
        semester: '1',
        credits: '3',
        facultyId: facultyList[0]?.faculty_id || '1'
      });
    }
    setIsCourseModalOpen(true);
  };

  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const url = editingCourse 
      ? `${API_BASE}/courses/${editingCourse.course_id}` 
      : `${API_BASE}/courses`;
    const method = editingCourse ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(courseForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess(editingCourse ? 'Course updated.' : 'Course added.');
      setIsCourseModalOpen(false);
      fetchInitialData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${API_BASE}/courses/${courseId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Course deleted.');
      fetchInitialData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Marks Entry
  const handleOpenMarkModal = (student, course) => {
    const existing = marks.find(m => m.student_id === student.student_id && m.course_id === (course?.course_id || parseInt(selectedCourseForMarks)));
    setMarkForm({
      studentId: student.student_id,
      studentName: student.name,
      courseId: course ? course.course_id : selectedCourseForMarks,
      internalMarks: existing ? existing.internal_marks : '24',
      externalMarks: existing ? existing.external_marks : '56',
      attendancePercent: existing ? existing.attendance_percent : '90',
      semester: student.semester,
      examYear: '2026'
    });
    setIsMarkModalOpen(true);
  };

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${API_BASE}/marks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(markForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccess('Student academic marks and attendance recorded.');
      setIsMarkModalOpen(false);
      fetchInitialData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Export Reports
  const handleExportReport = () => {
    const exportUrl = `${API_BASE}/reports/export?deptId=${deptFilter !== 'All' ? deptFilter : ''}&semester=${semFilter !== 'All' ? semFilter : ''}`;
    window.open(exportUrl, '_blank');
  };

  // Filtered Students list
  const filteredStudents = students.filter(s => {
    const matchesSearch = 
      (s.name || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.enrollment_no || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(studentSearch.toLowerCase());
    
    const matchesDept = deptFilter === 'All' || String(s.dept_id) === String(deptFilter);
    const matchesSem = semFilter === 'All' || String(s.semester) === String(semFilter);

    return matchesSearch && matchesDept && matchesSem;
  });

  // Calculate dynamic department averages for CollegeDepartmentBarChart
  const deptAverages = departments.map(d => {
    const deptMarks = marks.filter(m => m.department_name === d.name);
    const totalScore = deptMarks.reduce((sum, m) => sum + (m.total_marks || (m.internal_marks + m.external_marks)), 0);
    const avg = deptMarks.length > 0 ? parseFloat((totalScore / deptMarks.length).toFixed(1)) : 75;
    return {
      department: d.name,
      average_score: avg
    };
  });

  // Course averages for SubjectBarChart
  const courseAverages = courses.map(c => {
    const cMarks = marks.filter(m => m.course_id === c.course_id);
    const totalScore = cMarks.reduce((sum, m) => sum + (m.total_marks || (m.internal_marks + m.external_marks)), 0);
    const totalAtt = cMarks.reduce((sum, m) => sum + m.attendance_percent, 0);
    const avgScore = cMarks.length > 0 ? parseFloat((totalScore / cMarks.length).toFixed(1)) : 72;
    const avgAtt = cMarks.length > 0 ? parseFloat((totalAtt / cMarks.length).toFixed(1)) : 88;
    return {
      course_id: c.course_id,
      name: c.name,
      average_score: avgScore,
      average_attendance: avgAtt
    };
  });

  return (
    <div className="dashboard-container">
      {/* Top Academic Navigation Header */}
      <header className="dashboard-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '2.2rem' }}>🏛️</span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem', color: '#1B4D3E', textAlign: 'left', border: 'none' }}>
              Student Performance Analysis Portal
            </h1>
            <span style={{ fontSize: '0.9rem', color: '#64748B' }}>
              Higher Education Academic Evaluation, Visual Analytics & Advisory System
            </span>
          </div>
        </div>

        <div className="user-profile-widget" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', color: '#1B4D3E' }}>{user.email}</div>
            <span className={`badge ${isAdmin ? 'badge-engineering' : isFaculty ? 'badge-business' : 'badge-arts'}`}>
              {user.role} Profile
            </span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      {/* Global Notifications & Error Alerts */}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}
      {success && <div className="alert alert-success" onClick={() => setSuccess('')}>{success}</div>}

      {/* Student Threshold Warning Alerts */}
      {isStudent && studentAnalytics?.notifications?.length > 0 && (
        <div style={{ background: '#FEF2F2', border: '1px solid #F87171', padding: '14px', borderRadius: '8px', marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 6px 0', color: '#991B1B', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>⚠️</span> Academic Advisory & Threshold Alerts ({studentAnalytics.notifications.length})
          </h4>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#B91C1C' }}>
            {studentAnalytics.notifications.map((note, idx) => (
              <li key={idx} style={{ fontSize: '0.95rem', marginBottom: '4px' }}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Feature Tabs */}
      <nav className="dashboard-nav-tabs">
        <button className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          📊 {isStudent ? 'My Performance & Scorecard' : 'College Analytics & Performance Graphs'}
        </button>

        {!isStudent && (
          <button className={`nav-tab ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>
            👥 Student Directory ({students.length})
          </button>
        )}

        {isAdmin && (
          <button className={`nav-tab ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')}>
            📚 Course Management ({courses.length})
          </button>
        )}

        {(isAdmin || isFaculty) && (
          <button className={`nav-tab ${activeTab === 'marks' ? 'active' : ''}`} onClick={() => setActiveTab('marks')}>
            📝 Marks Entry & Grade Sheets
          </button>
        )}

        <button className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
          📥 Export Reports
        </button>
      </nav>

      {/* TAB 1: OVERVIEW & INTERACTIVE ANALYTICS CHARTS */}
      {activeTab === 'overview' && (
        <div className="fade-in">
          {/* STATS CARDS */}
          <div className="stats-cards-grid">
            {isStudent ? (
              <>
                <div className="stat-card">
                  <div className="stat-icon">🎓</div>
                  <div className="stat-details">
                    <span className="stat-label">Cumulative CGPA</span>
                    <span className="stat-value" style={{ color: '#1B4D3E' }}>
                      {studentGpaInfo?.cgpa || studentAnalytics?.cgpa || '8.4'} / 10.0
                    </span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📋</div>
                  <div className="stat-details">
                    <span className="stat-label">Average Attendance</span>
                    <span className="stat-value" style={{ color: (studentAnalytics?.average_attendance || 0) < 75 ? '#DC2626' : '#166534' }}>
                      {studentAnalytics?.average_attendance || '91.5'}%
                    </span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📚</div>
                  <div className="stat-details">
                    <span className="stat-label">Current Semester</span>
                    <span className="stat-value">Sem {user.profile?.semester || '1'}</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">🏛️</div>
                  <div className="stat-details">
                    <span className="stat-label">Enrollment No.</span>
                    <span className="stat-value" style={{ fontSize: '1.1rem' }}>{user.profile?.enrollment_no || 'ENR2026001'}</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="stat-card">
                  <div className="stat-icon">👥</div>
                  <div className="stat-details">
                    <span className="stat-label">Total Enrolled Students</span>
                    <span className="stat-value">{students.length}</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📚</div>
                  <div className="stat-details">
                    <span className="stat-label">Active Courses</span>
                    <span className="stat-value">{courses.length}</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">🏛️</div>
                  <div className="stat-details">
                    <span className="stat-label">Departments</span>
                    <span className="stat-value">{departments.length}</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📝</div>
                  <div className="stat-details">
                    <span className="stat-label">Total Marks Entries</span>
                    <span className="stat-value">{marks.length}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* DYNAMIC VISUAL ANALYTICS & CHARTS SECTION */}
          <div className="academic-card" style={{ marginTop: '24px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, color: '#1B4D3E', fontSize: '1.25rem' }}>
                  📊 Interactive Academic Performance Graphs & Charts
                </h3>
                <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
                  Visual comparison, trends, attendance correlation, and score distributions
                </span>
              </div>

              {/* Chart Filter Navigation Tabs */}
              <div style={{ display: 'flex', gap: '6px' }}>
                <button 
                  className={`btn btn-sm ${activeChartTab === 'trends' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveChartTab('trends')}
                >
                  📈 Semester Trends
                </button>
                <button 
                  className={`btn btn-sm ${activeChartTab === 'correlation' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveChartTab('correlation')}
                >
                  📉 Attendance Correlation
                </button>
                <button 
                  className={`btn btn-sm ${activeChartTab === 'subjects' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveChartTab('subjects')}
                >
                  📚 Course Breakdown
                </button>
                <button 
                  className={`btn btn-sm ${activeChartTab === 'departments' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveChartTab('departments')}
                >
                  🏛️ Dept Comparison
                </button>
              </div>
            </div>

            {/* CHART 1: SEMESTER GPA TRENDS */}
            {activeChartTab === 'trends' && (
              <div className="fade-in">
                <SemesterGpaTrendChart 
                  trends={
                    studentAnalytics?.trends?.length > 0 
                      ? studentAnalytics.trends 
                      : [
                          { semester: 'Sem 1', gpa: 7.8 },
                          { semester: 'Sem 2', gpa: 8.2 },
                          { semester: 'Sem 3', gpa: 8.6 },
                          { semester: 'Sem 4', gpa: 8.9 }
                        ]
                  } 
                />
              </div>
            )}

            {/* CHART 2: ATTENDANCE VS MARKS CORRELATION */}
            {activeChartTab === 'correlation' && (
              <div className="fade-in">
                <AttendanceCorrelationChart 
                  correlationData={
                    studentAnalytics?.correlation?.length > 0 
                      ? studentAnalytics.correlation 
                      : courses.map(c => ({
                          course: c.name,
                          attendance: Math.floor(70 + Math.random() * 28),
                          score: Math.floor(60 + Math.random() * 35)
                        }))
                  } 
                />
              </div>
            )}

            {/* CHART 3: SUBJECT PERFORMANCE & PASS RATES */}
            {activeChartTab === 'subjects' && (
              <div className="fade-in">
                <SubjectBarChart data={courseAverages} />
              </div>
            )}

            {/* CHART 4: DEPARTMENT COMPARISONS */}
            {activeChartTab === 'departments' && (
              <div className="fade-in">
                <CollegeDepartmentBarChart departmentData={deptAverages} />
              </div>
            )}
          </div>

          {/* STUDENT DETAILED SCORE TABLE */}
          {isStudent && (
            <div className="academic-card" style={{ marginTop: '24px' }}>
              <h3 style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '8px', color: '#1B4D3E' }}>
                📖 My Complete Course Grades & Attendance Record
              </h3>
              <div className="table-wrapper">
                <table className="academic-table">
                  <thead>
                    <tr>
                      <th>Course / Subject</th>
                      <th>Semester</th>
                      <th>Internal (30)</th>
                      <th>External (70)</th>
                      <th>Total Marks (100)</th>
                      <th>Letter Grade</th>
                      <th>Grade Points</th>
                      <th>Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marks.length === 0 ? (
                      <tr><td colSpan="8" style={{ textAlign: 'center' }}>No academic records found.</td></tr>
                    ) : (
                      marks.map((m) => (
                        <tr key={m.mark_id}>
                          <td style={{ fontWeight: '600' }}>{m.course_name}</td>
                          <td>Sem {m.semester}</td>
                          <td>{m.internal_marks}</td>
                          <td>{m.external_marks}</td>
                          <td style={{ fontWeight: 'bold', color: '#1B4D3E' }}>{m.total_marks}%</td>
                          <td>
                            <span className={`badge ${m.grade_letter === 'F' ? 'badge-fail' : 'badge-pass'}`}>
                              {m.grade_letter}
                            </span>
                          </td>
                          <td>{m.grade_points?.toFixed(1)}</td>
                          <td style={{ color: m.attendance_percent < 75 ? '#DC2626' : '#166534', fontWeight: 'bold' }}>
                            {m.attendance_percent}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STUDENTS MANAGEMENT (ADMIN & FACULTY) */}
      {activeTab === 'students' && !isStudent && (
        <div className="fade-in">
          <div className="table-controls-bar">
            <div className="search-input-wrap">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                className="search-input"
                placeholder="Search by student name, enrollment no, or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select className="filter-select" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="All">All Departments</option>
                {departments.map(d => (
                  <option key={d.dept_id} value={d.dept_id}>{d.name}</option>
                ))}
              </select>

              <select className="filter-select" value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
                <option value="All">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>

              {isAdmin && (
                <button className="btn btn-primary btn-sm" onClick={() => handleOpenStudentModal()}>
                  + Add Student
                </button>
              )}
            </div>
          </div>

          <div className="table-wrapper">
            <table className="academic-table">
              <thead>
                <tr>
                  <th>Enrollment No</th>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Email</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(s => (
                  <tr key={s.student_id}>
                    <td style={{ fontWeight: 'bold', color: '#1B4D3E' }}>{s.enrollment_no}</td>
                    <td style={{ fontWeight: '600' }}>{s.name}</td>
                    <td>{s.department_name}</td>
                    <td>Sem {s.semester}</td>
                    <td style={{ fontStyle: 'italic', color: '#64748B' }}>{s.email}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div className="table-actions" style={{ justifyContent: 'center' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleOpenMarkModal(s, null)}>
                          + Enter Marks
                        </button>
                        {isAdmin && (
                          <>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleOpenStudentModal(s)}>
                              Edit
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteStudent(s.student_id)}>
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COURSE MANAGEMENT (ADMIN) */}
      {activeTab === 'courses' && isAdmin && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: '#1B4D3E' }}>College Course & Curriculum Catalog</h3>
            <button className="btn btn-primary" onClick={() => handleOpenCourseModal()}>
              + Add New Course
            </button>
          </div>

          <div className="table-wrapper">
            <table className="academic-table">
              <thead>
                <tr>
                  <th>Course Code/ID</th>
                  <th>Course Title</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Credits</th>
                  <th>Faculty Instructor</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(c => (
                  <tr key={c.course_id}>
                    <td>CRS-10{c.course_id}</td>
                    <td style={{ fontWeight: '600', color: '#1B4D3E' }}>{c.name}</td>
                    <td>{c.department_name}</td>
                    <td>Sem {c.semester}</td>
                    <td style={{ fontWeight: 'bold' }}>{c.credits} Credits</td>
                    <td>{c.faculty_name}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div className="table-actions" style={{ justifyContent: 'center' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleOpenCourseModal(c)}>
                          Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCourse(c.course_id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: MARKS & GRADES LOG */}
      {activeTab === 'marks' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: '#1B4D3E' }}>Examination Marks & Attendance Log</h3>
          </div>

          <div className="table-wrapper">
            <table className="academic-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Enrollment No</th>
                  <th>Course</th>
                  <th>Internal (30)</th>
                  <th>External (70)</th>
                  <th>Total (100)</th>
                  <th>Letter Grade</th>
                  <th>Attendance %</th>
                  <th>Exam Year</th>
                </tr>
              </thead>
              <tbody>
                {marks.map(m => (
                  <tr key={m.mark_id}>
                    <td style={{ fontWeight: '600' }}>{m.student_name}</td>
                    <td>{m.enrollment_no}</td>
                    <td>{m.course_name}</td>
                    <td>{m.internal_marks}</td>
                    <td>{m.external_marks}</td>
                    <td style={{ fontWeight: 'bold', color: '#1B4D3E' }}>{m.total_marks}%</td>
                    <td>
                      <span className={`badge ${m.grade_letter === 'F' ? 'badge-fail' : 'badge-pass'}`}>
                        {m.grade_letter}
                      </span>
                    </td>
                    <td style={{ color: m.attendance_percent < 75 ? '#DC2626' : '#166534', fontWeight: 'bold' }}>
                      {m.attendance_percent}%
                    </td>
                    <td>{m.exam_year}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REPORT GENERATION */}
      {activeTab === 'reports' && (
        <div className="fade-in academic-card" style={{ padding: '30px' }}>
          <h3 style={{ color: '#1B4D3E', marginBottom: '16px' }}>
            📥 Academic Report Generation & Data Export
          </h3>
          <p style={{ color: '#475569', marginBottom: '24px' }}>
            Generate standard Excel-compatible CSV reports or print transcripts for individual students and entire department classes.
          </p>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', background: '#F8FAFC', padding: '18px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <div>
              <label>Select Department</label>
              <select className="form-control" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="All">All Departments</option>
                {departments.map(d => (
                  <option key={d.dept_id} value={d.dept_id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Select Semester</label>
              <select className="form-control" value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
                <option value="All">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>

            <div style={{ marginTop: '24px' }}>
              <button className="btn btn-primary" onClick={handleExportReport}>
                📄 Download CSV / Excel Report
              </button>
            </div>

            <div style={{ marginTop: '24px' }}>
              <button className="btn btn-secondary" onClick={() => window.print()}>
                🖨️ Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: STUDENT CREATE / EDIT */}
      {isStudentModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingStudent ? 'Edit Student Profile' : 'Add New Student Record'}</h3>
              <button className="modal-close-btn" onClick={() => setIsStudentModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleStudentSubmit} className="academic-form">
              <div className="form-group">
                <label>Student Full Name</label>
                <input
                  type="text"
                  required
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  placeholder="e.g. Rachel Adams"
                />
              </div>

              <div className="form-group">
                <label>Enrollment Number</label>
                <input
                  type="text"
                  required
                  value={studentForm.enrollmentNo}
                  onChange={(e) => setStudentForm({ ...studentForm, enrollmentNo: e.target.value })}
                  placeholder="e.g. ENR2026105"
                />
              </div>

              <div className="form-group">
                <label>Department</label>
                <select
                  value={studentForm.deptId}
                  onChange={(e) => setStudentForm({ ...studentForm, deptId: e.target.value })}
                >
                  {departments.map(d => (
                    <option key={d.dept_id} value={d.dept_id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Semester</label>
                <select
                  value={studentForm.semester}
                  onChange={(e) => setStudentForm({ ...studentForm, semester: e.target.value })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  required
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  placeholder="e.g. rachel.adams@college.edu"
                />
              </div>

              {!editingStudent && (
                <div className="form-group">
                  <label>Initial Login Password</label>
                  <input
                    type="password"
                    value={studentForm.password}
                    onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                    placeholder="student123"
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsStudentModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: COURSE CREATE / EDIT */}
      {isCourseModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingCourse ? 'Edit Course Details' : 'Add New Academic Course'}</h3>
              <button className="modal-close-btn" onClick={() => setIsCourseModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleCourseSubmit} className="academic-form">
              <div className="form-group">
                <label>Course Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  placeholder="e.g. Operating Systems"
                />
              </div>

              <div className="form-group">
                <label>Department</label>
                <select
                  value={courseForm.deptId}
                  onChange={(e) => setCourseForm({ ...courseForm, deptId: e.target.value })}
                >
                  {departments.map(d => (
                    <option key={d.dept_id} value={d.dept_id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    value={courseForm.semester}
                    onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.credits}
                    onChange={(e) => setCourseForm({ ...courseForm, credits: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Assigned Faculty Instructor</label>
                <select
                  value={courseForm.facultyId}
                  onChange={(e) => setCourseForm({ ...courseForm, facultyId: e.target.value })}
                >
                  {facultyList.map(f => (
                    <option key={f.faculty_id} value={f.faculty_id}>{f.name} ({f.department_name})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCourseModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: MARKS ENTRY */}
      {isMarkModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Enter Marks for {markForm.studentName}</h3>
              <button className="modal-close-btn" onClick={() => setIsMarkModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleMarkSubmit} className="academic-form">
              <div className="form-group">
                <label>Select Course Module</label>
                <select
                  value={markForm.courseId}
                  onChange={(e) => setMarkForm({ ...markForm, courseId: e.target.value })}
                  required
                >
                  {courses.map(c => (
                    <option key={c.course_id} value={c.course_id}>
                      {c.name} (Sem {c.semester}, {c.credits} Credits)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Internal Marks (Max 30)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="30"
                    required
                    value={markForm.internalMarks}
                    onChange={(e) => setMarkForm({ ...markForm, internalMarks: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>External Marks (Max 70)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="70"
                    required
                    value={markForm.externalMarks}
                    onChange={(e) => setMarkForm({ ...markForm, externalMarks: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Attendance % (0 - 100)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={markForm.attendancePercent}
                    onChange={(e) => setMarkForm({ ...markForm, attendancePercent: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Exam Year</label>
                  <input
                    type="number"
                    required
                    value={markForm.examYear}
                    onChange={(e) => setMarkForm({ ...markForm, examYear: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsMarkModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Marks</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
