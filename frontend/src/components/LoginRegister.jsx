import React, { useState } from 'react';
import { API_BASE } from '../apiConfig';

export default function LoginRegister({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Student');
  
  // Registration specific fields
  const [name, setName] = useState('');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [deptId, setDeptId] = useState('1');
  const [semester, setSemester] = useState('1');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const url = isLogin ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
    const payload = isLogin 
      ? { email, password } 
      : { 
          email, 
          password, 
          role,
          name,
          deptId: parseInt(deptId),
          ...(role === 'Student' ? { enrollmentNo, semester: parseInt(semester) } : {})
        };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed. Please verify credentials.');
      }

      if (isLogin) {
        localStorage.setItem('student_perf_token', data.token);
        localStorage.setItem('student_perf_user', JSON.stringify(data.user));
        onLoginSuccess(data.user, data.token);
      } else {
        setSuccess('Registration successful! You can now log in with your credentials.');
        setIsLogin(true);
        setPassword('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillPreset = (userType) => {
    setError('');
    setSuccess('');
    if (userType === 'admin') {
      setEmail('admin@college.edu');
      setPassword('adminpassword');
    } else if (userType === 'faculty') {
      setEmail('turing@college.edu');
      setPassword('teacher123');
    } else if (userType === 'student') {
      setEmail('john.smith@college.edu');
      setPassword('student123');
    }
  };

  return (
    <div className="auth-container">
      {/* 3D Floating Book Animation Effect (Left) */}
      <div className="floating-book-left">
        <div className="book-3d">
          <div className="book-spine"></div>
          <div className="book-pages"></div>
          <div className="book-cover-front">
            <div className="book-icon">🏛️</div>
            <div className="book-title">COLLEGE</div>
          </div>
        </div>
        <div className="book-shadow"></div>
      </div>

      {/* 3D Floating Book Animation Effect (Right) */}
      <div className="floating-book-right">
        <div className="book-3d-secondary">
          <div className="book-spine" style={{ background: '#111' }}></div>
          <div className="book-pages"></div>
          <div className="book-cover-front book-cover-front-secondary">
            <div className="book-icon">📊</div>
            <div className="book-title">ANALYTICS</div>
          </div>
        </div>
        <div className="book-shadow"></div>
      </div>

      {/* Main Authentication Card */}
      <div className="academic-card" style={{ width: '100%', maxWidth: '480px', padding: '30px' }}>
        <h1 style={{ fontSize: '1.7rem', marginBottom: '16px', textAlign: 'center' }}>
          Student Performance Analysis
        </h1>
        
        <div className="tabs" style={{ marginBottom: '18px', display: 'flex', gap: '8px', justifyContent: 'center' }}>
          <button 
            type="button" 
            className={`btn ${isLogin ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
          >
            🔐 Portal Login
          </button>
          <button 
            type="button" 
            className={`btn ${!isLogin ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
          >
            📝 Register Account
          </button>
        </div>

        {error && <div className="alert alert-danger" style={{ marginBottom: '12px' }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '12px' }}>{success}</div>}

        {/* Quick Fill Preset Credentials Box */}
        {isLogin && (
          <div className="credential-presets" style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '12px', borderRadius: '6px', marginBottom: '18px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '0.85rem', color: '#166534', marginBottom: '8px', textTransform: 'uppercase' }}>
              ⚡ Demo Preset One-Click Logins:
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillPreset('admin')}>
                👑 Admin
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillPreset('faculty')}>
                👨‍🏫 Faculty
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillPreset('student')}>
                🎓 Student
              </button>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569' }}>
              <span>Admin: <code>admin@college.edu</code></span> | <span>Faculty: <code>turing@college.edu</code></span> | <span>Student: <code>john.smith@college.edu</code></span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="e.g. name@college.edu"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter password"
            />
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label htmlFor="role">User Role</label>
                <select
                  id="role"
                  className="form-control"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="Student">Student</option>
                  <option value="Faculty">Faculty</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Enter full name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="deptId">Department</label>
                <select
                  id="deptId"
                  className="form-control"
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                >
                  <option value="1">Computer Science & Engineering</option>
                  <option value="2">Electrical & Electronics Engineering</option>
                  <option value="3">Mechanical Engineering</option>
                </select>
              </div>

              {role === 'Student' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group">
                    <label htmlFor="enrollmentNo">Enrollment No.</label>
                    <input
                      id="enrollmentNo"
                      type="text"
                      className="form-control"
                      value={enrollmentNo}
                      onChange={(e) => setEnrollmentNo(e.target.value)}
                      required
                      placeholder="e.g. ENR2026099"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="semester">Semester</label>
                    <select
                      id="semester"
                      className="form-control"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                    >
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                      <option value="3">Semester 3</option>
                      <option value="4">Semester 4</option>
                      <option value="5">Semester 5</option>
                      <option value="6">Semester 6</option>
                      <option value="7">Semester 7</option>
                      <option value="8">Semester 8</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '16px', padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : isLogin ? 'Access Portal' : 'Register Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
