import React from 'react';

// 1. Custom SVG Bar Chart for Subject-wise Pass Rates & Averages
export function SubjectBarChart({ data = [] }) {
  if (!data || data.length === 0) {
    return <div className="empty-state">No subject analytics available.</div>;
  }

  const svgWidth = 600;
  const svgHeight = 300;
  const padding = { top: 35, right: 30, bottom: 65, left: 55 };
  
  const chartWidth = svgWidth - padding.left - padding.right;
  const chartHeight = svgHeight - padding.top - padding.bottom;
  const maxVal = 100;

  const barWidth = Math.min(32, chartWidth / (data.length * 2.5));
  const gap = barWidth * 0.35;
  const groupWidth = barWidth * 2 + gap;
  const groupGap = (chartWidth - (groupWidth * data.length)) / (data.length + 1);

  return (
    <div className="chart-container">
      <div className="chart-title">📚 Course / Subject Performance & Pass Rates (%)</div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ minWidth: '480px' }}>
          {[0, 25, 50, 75, 100].map((gridVal) => {
            const y = padding.top + chartHeight - (gridVal / maxVal) * chartHeight;
            return (
              <g key={gridVal}>
                <line x1={padding.left} y1={y} x2={padding.left + chartWidth} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding.left - 10} y={y + 4} fill="#475569" fontSize="12" textAnchor="end">{gridVal}%</text>
              </g>
            );
          })}

          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />
          <line x1={padding.left} y1={padding.top + chartHeight} x2={padding.left + chartWidth} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />

          {data.map((item, index) => {
            const groupX = padding.left + groupGap + index * (groupWidth + groupGap);
            const avgVal = item.average_score || item.averagePercentage || 0;
            const passVal = item.average_attendance || item.passRate || 0;
            const subName = (item.name || item.subjectName || 'Course').toString();

            const avgHeight = (avgVal / maxVal) * chartHeight;
            const passHeight = (passVal / maxVal) * chartHeight;

            const avgY = padding.top + chartHeight - avgHeight;
            const passY = padding.top + chartHeight - passHeight;

            const avgX = groupX;
            const passX = groupX + barWidth + gap;

            return (
              <g key={item.course_id || item.subjectId || index}>
                <rect x={avgX} y={avgY} width={barWidth} height={Math.max(2, avgHeight)} fill="#1B4D3E" rx="3">
                  <title>{`${subName} Avg: ${avgVal}%`}</title>
                </rect>
                <text x={avgX + barWidth / 2} y={avgY - 5} fill="#1B4D3E" fontSize="10" fontWeight="bold" textAnchor="middle">
                  {avgVal}%
                </text>

                <rect x={passX} y={passY} width={barWidth} height={Math.max(2, passHeight)} fill="#86EFAC" stroke="#1B4D3E" strokeWidth="1" rx="3">
                  <title>{`${subName} Attendance/Pass: ${passVal}%`}</title>
                </rect>
                <text x={passX + barWidth / 2} y={passY - 5} fill="#166534" fontSize="10" fontWeight="bold" textAnchor="middle">
                  {passVal}%
                </text>

                <text
                  x={groupX + groupWidth / 2}
                  y={padding.top + chartHeight + 18}
                  fill="#1E293B"
                  fontSize="11"
                  textAnchor="end"
                  transform={`rotate(-25, ${groupX + groupWidth / 2}, ${padding.top + chartHeight + 18})`}
                >
                  {subName.length > 14 ? `${subName.slice(0, 12)}...` : subName}
                </text>
              </g>
            );
          })}

          <g transform={`translate(${padding.left + chartWidth / 2 - 110}, 12)`}>
            <rect x="0" y="0" width="12" height="12" fill="#1B4D3E" rx="2" />
            <text x="18" y="10" fontSize="11" fill="#1E293B">Average Score %</text>

            <rect x="130" y="0" width="12" height="12" fill="#86EFAC" stroke="#1B4D3E" strokeWidth="1" rx="2" />
            <text x="148" y="10" fontSize="11" fill="#1E293B">Attendance %</text>
          </g>
        </svg>
      </div>
    </div>
  );
}


// 2. Custom SVG Bar Chart for College & Department Comparison
export function CollegeDepartmentBarChart({ departmentData = [] }) {
  if (!departmentData || departmentData.length === 0) {
    return <div className="empty-state">No department comparison dataset available.</div>;
  }

  const svgWidth = 620;
  const svgHeight = 320;
  const padding = { top: 40, right: 30, bottom: 75, left: 55 };

  const chartWidth = svgWidth - padding.left - padding.right;
  const chartHeight = svgHeight - padding.top - padding.bottom;
  const maxVal = 100;

  const barWidth = Math.min(36, chartWidth / (departmentData.length * 2.2));
  const groupGap = (chartWidth - (barWidth * departmentData.length)) / (departmentData.length + 1);

  return (
    <div className="chart-container">
      <div className="chart-title">🏛️ Department Academic Performance Comparison</div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ minWidth: '480px' }}>
          {[0, 25, 50, 75, 100].map((gridVal) => {
            const y = padding.top + chartHeight - (gridVal / maxVal) * chartHeight;
            return (
              <g key={gridVal}>
                <line x1={padding.left} y1={y} x2={padding.left + chartWidth} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding.left - 10} y={y + 4} fill="#475569" fontSize="12" textAnchor="end">{gridVal}%</text>
              </g>
            );
          })}

          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />
          <line x1={padding.left} y1={padding.top + chartHeight} x2={padding.left + chartWidth} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />

          {departmentData.map((item, index) => {
            const x = padding.left + groupGap + index * (barWidth + groupGap);
            const val = item.average_score || item.averagePercentage || 75;
            const barH = (val / maxVal) * chartHeight;
            const y = padding.top + chartHeight - barH;

            const name = (item.department || item.name || 'Dept').toString();
            const barColor = val >= 80 ? '#10B981' : val >= 70 ? '#3B82F6' : val >= 60 ? '#F59E0B' : '#EF4444';

            return (
              <g key={name || index}>
                <rect x={x} y={y} width={barWidth} height={Math.max(2, barH)} fill={barColor} rx="4">
                  <title>{`${name}: ${val}% Average`}</title>
                </rect>
                <text x={x + barWidth / 2} y={y - 6} fill="#1E293B" fontSize="11" fontWeight="bold" textAnchor="middle">
                  {val}%
                </text>

                <text
                  x={x + barWidth / 2}
                  y={padding.top + chartHeight + 18}
                  fill="#334155"
                  fontSize="11"
                  textAnchor="end"
                  transform={`rotate(-28, ${x + barWidth / 2}, ${padding.top + chartHeight + 18})`}
                >
                  {name.length > 18 ? `${name.slice(0, 16)}...` : name}
                </text>
              </g>
            );
          })}

          <g transform={`translate(${padding.left + chartWidth / 2 - 130}, 14)`}>
            <circle cx="0" cy="5" r="5" fill="#10B981" />
            <text x="10" y="9" fontSize="11" fill="#334155">&ge;80% High</text>

            <circle cx="90" cy="5" r="5" fill="#3B82F6" />
            <text x="100" y="9" fontSize="11" fill="#334155">70-79% Honors</text>

            <circle cx="190" cy="5" r="5" fill="#F59E0B" />
            <text x="200" y="9" fontSize="11" fill="#334155">60-69% Good</text>
          </g>
        </svg>
      </div>
    </div>
  );
}


// 3. Custom SVG Semester GPA Trend Line Chart
export function SemesterGpaTrendChart({ trends = [] }) {
  if (!trends || trends.length === 0) {
    return <div className="empty-state">No semester GPA progression data available.</div>;
  }

  const svgWidth = 600;
  const svgHeight = 280;
  const padding = { top: 35, right: 30, bottom: 50, left: 55 };

  const chartWidth = svgWidth - padding.left - padding.right;
  const chartHeight = svgHeight - padding.top - padding.bottom;
  const maxGpa = 10.0;

  const getX = (index) => {
    if (trends.length <= 1) return padding.left + chartWidth / 2;
    return padding.left + (index / (trends.length - 1)) * chartWidth;
  };

  const getY = (gpaVal) => {
    return padding.top + chartHeight - (gpaVal / maxGpa) * chartHeight;
  };

  const pathStr = trends
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(pt.gpa)}`)
    .join(' ');

  return (
    <div className="chart-container">
      <div className="chart-title">📈 Semester-wise GPA Progression (10-Point Scale)</div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ minWidth: '460px' }}>
          {[0, 2.5, 5.0, 7.5, 10.0].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line x1={padding.left} y1={y} x2={padding.left + chartWidth} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding.left - 10} y={y + 4} fill="#475569" fontSize="11" textAnchor="end">{val.toFixed(1)}</text>
              </g>
            );
          })}

          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />
          <line x1={padding.left} y1={padding.top + chartHeight} x2={padding.left + chartWidth} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />

          {/* Threshold alert line at 5.0 GPA */}
          <line
            x1={padding.left}
            y1={getY(5.0)}
            x2={padding.left + chartWidth}
            y2={getY(5.0)}
            stroke="#EF4444"
            strokeWidth="1.5"
            strokeDasharray="6 3"
          />
          <text x={padding.left + chartWidth - 10} y={getY(5.0) - 6} fill="#EF4444" fontSize="10" textAnchor="end">
            At-Risk Threshold (5.0)
          </text>

          {/* Trend Line */}
          {pathStr && <path d={pathStr} fill="none" stroke="#1B4D3E" strokeWidth="3" />}

          {/* Trend Points */}
          {trends.map((pt, idx) => {
            const x = getX(idx);
            const y = getY(pt.gpa);
            return (
              <g key={idx}>
                <circle cx={x} cy={y} r="5" fill="#1B4D3E" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={x} y={y - 8} fill="#1B4D3E" fontSize="11" fontWeight="bold" textAnchor="middle">
                  {pt.gpa}
                </text>
                <text x={x} y={padding.top + chartHeight + 18} fill="#1E293B" fontSize="11" textAnchor="middle">
                  {pt.semester}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}


// 4. Custom SVG Attendance vs Performance Correlation Chart
export function AttendanceCorrelationChart({ correlationData = [] }) {
  if (!correlationData || correlationData.length === 0) {
    return <div className="empty-state">No attendance correlation data available.</div>;
  }

  const svgWidth = 600;
  const svgHeight = 290;
  const padding = { top: 35, right: 30, bottom: 65, left: 55 };

  const chartWidth = svgWidth - padding.left - padding.right;
  const chartHeight = svgHeight - padding.top - padding.bottom;
  const maxVal = 100;

  const barWidth = Math.min(30, chartWidth / (correlationData.length * 2.2));
  const groupWidth = barWidth * 2 + 4;
  const groupGap = (chartWidth - (groupWidth * correlationData.length)) / (correlationData.length + 1);

  return (
    <div className="chart-container">
      <div className="chart-title">📉 Attendance % vs Examination Score % Correlation</div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ minWidth: '480px' }}>
          {[0, 25, 50, 75, 100].map((gridVal) => {
            const y = padding.top + chartHeight - (gridVal / maxVal) * chartHeight;
            return (
              <g key={gridVal}>
                <line x1={padding.left} y1={y} x2={padding.left + chartWidth} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding.left - 10} y={y + 4} fill="#475569" fontSize="11" textAnchor="end">{gridVal}%</text>
              </g>
            );
          })}

          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />
          <line x1={padding.left} y1={padding.top + chartHeight} x2={padding.left + chartWidth} y2={padding.top + chartHeight} stroke="#1E293B" strokeWidth="1.5" />

          {/* 75% Attendance minimum benchmark line */}
          <line
            x1={padding.left}
            y1={padding.top + chartHeight - (75 / maxVal) * chartHeight}
            x2={padding.left + chartWidth}
            y2={padding.top + chartHeight - (75 / maxVal) * chartHeight}
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {correlationData.map((item, idx) => {
            const groupX = padding.left + groupGap + idx * (groupWidth + groupGap);
            const attH = (item.attendance / maxVal) * chartHeight;
            const scrH = (item.score / maxVal) * chartHeight;

            const attY = padding.top + chartHeight - attH;
            const scrY = padding.top + chartHeight - scrH;

            const attX = groupX;
            const scrX = groupX + barWidth + 4;

            const isLowAttendance = item.attendance < 75;

            return (
              <g key={idx}>
                {/* Attendance Bar */}
                <rect x={attX} y={attY} width={barWidth} height={Math.max(2, attH)} fill={isLowAttendance ? '#EF4444' : '#3B82F6'} rx="2">
                  <title>{`${item.course}: Attendance ${item.attendance}%`}</title>
                </rect>
                <text x={attX + barWidth / 2} y={attY - 4} fill={isLowAttendance ? '#EF4444' : '#3B82F6'} fontSize="9" fontWeight="bold" textAnchor="middle">
                  {item.attendance}%
                </text>

                {/* Score Bar */}
                <rect x={scrX} y={scrY} width={barWidth} height={Math.max(2, scrH)} fill="#10B981" rx="2">
                  <title>{`${item.course}: Score ${item.score}%`}</title>
                </rect>
                <text x={scrX + barWidth / 2} y={scrY - 4} fill="#10B981" fontSize="9" fontWeight="bold" textAnchor="middle">
                  {item.score}%
                </text>

                {/* Course Name */}
                <text
                  x={groupX + groupWidth / 2}
                  y={padding.top + chartHeight + 16}
                  fill="#1E293B"
                  fontSize="10"
                  textAnchor="end"
                  transform={`rotate(-25, ${groupX + groupWidth / 2}, ${padding.top + chartHeight + 16})`}
                >
                  {item.course?.length > 12 ? `${item.course.slice(0, 10)}...` : item.course}
                </text>
              </g>
            );
          })}

          <g transform={`translate(${padding.left + chartWidth / 2 - 120}, 12)`}>
            <rect x="0" y="0" width="10" height="10" fill="#3B82F6" rx="2" />
            <text x="14" y="9" fontSize="11" fill="#1E293B">Attendance %</text>

            <rect x="110" y="0" width="10" height="10" fill="#10B981" rx="2" />
            <text x="124" y="9" fontSize="11" fill="#1E293B">Exam Score %</text>

            <rect x="220" y="0" width="10" height="10" fill="#EF4444" rx="2" />
            <text x="234" y="9" fontSize="11" fill="#1E293B">&lt;75% Alert</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
