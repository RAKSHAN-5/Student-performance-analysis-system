import React, { useState } from 'react';

export default function StudentTable({ students, role, onEdit, onDelete, onRecordScore, onViewTrend }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollegeFilter, setSelectedCollegeFilter] = useState('All');

  if (!students || students.length === 0) {
    return <div className="empty-state">No college student records found.</div>;
  }

  const isAdminOrTeacher = role === 'Admin' || role === 'Teacher';

  // Filter students safely based on search query and college type filter
  const filteredStudents = (students || []).filter((s) => {
    if (!s) return false;
    const name = (s.FullName || s.fullName || '').toString();
    const dept = (s.Department || s.Class || '').toString();
    const sem = (s.Semester || '').toString();

    const matchesSearch = 
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sem.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCollege = 
      selectedCollegeFilter === 'All' || s.CollegeType === selectedCollegeFilter;

    return matchesSearch && matchesCollege;
  });

  const getCollegeBadgeClass = (type) => {
    if (!type) return 'badge-secondary';
    const str = type.toString();
    if (str.includes('Engineering')) return 'badge-engineering';
    if (str.includes('Business')) return 'badge-business';
    if (str.includes('Arts')) return 'badge-arts';
    return 'badge-secondary';
  };

  return (
    <div className="table-section-container">
      {/* Table Filter Controls */}
      <div className="table-controls-bar">
        <div className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search student name, department, or semester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-select-wrap">
          <label htmlFor="college-filter" style={{ display: 'inline', marginRight: '8px', fontSize: '0.9rem' }}>
            Filter College:
          </label>
          <select
            id="college-filter"
            className="filter-select"
            value={selectedCollegeFilter}
            onChange={(e) => setSelectedCollegeFilter(e.target.value)}
          >
            <option value="All">All College Types</option>
            <option value="Engineering & Technology College">Engineering & Tech</option>
            <option value="School of Business & Management">Business & Management</option>
            <option value="Arts & Science College">Arts & Science</option>
          </select>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="academic-table">
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Student Name</th>
              <th style={{ textAlign: 'left' }}>College Type</th>
              <th style={{ textAlign: 'left' }}>Department</th>
              <th style={{ textAlign: 'left' }}>Semester</th>
              <th style={{ textAlign: 'left' }}>Account</th>
              <th style={{ textAlign: 'center' }}>Academic Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                  No student records match your filter criteria.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => (
                <tr key={student.StudentID}>
                  <td style={{ fontWeight: '600', color: '#1B4D3E' }}>{student.FullName || student.fullName}</td>
                  <td>
                    <span className={`badge ${getCollegeBadgeClass(student.CollegeType)}`}>
                      {student.CollegeType ? student.CollegeType.replace(' College', '') : 'N/A'}
                    </span>
                  </td>
                  <td style={{ fontWeight: '500' }}>{student.Department || student.Class || 'N/A'}</td>
                  <td>{student.Semester || 'Semester 3'}</td>
                  <td style={{ fontStyle: 'italic', color: student.Username ? '#1E293B' : '#94A3B8' }}>
                    {student.Username ? `@${student.Username}` : 'None'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div className="table-actions" style={{ justifyContent: 'center' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => onViewTrend(student.StudentID)}
                      >
                        📊 View Analytics & Remarks
                      </button>
                      
                      {isAdminOrTeacher && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => onRecordScore(student)}
                          >
                            + Record Score
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => onEdit(student)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => onDelete(student.StudentID)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
