import usePageTitle from '../../utils/usePageTitle'
import PageHeader from '../../components/common/PageHeader'
import StatItem from '../../components/common/StatItem'
import StatRow from '../../components/common/StatRow'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { getAnalytics, getAuditLogs } from '../../services/adminService'
import { formatDate, formatDateTime, formatNumber, formatWeekday } from '../../utils/locale'
import useHomeData from '../public/useHomeData'
import AdminTable from './AdminTable'
import './admin.css'

const roles = ['admin', 'instructor', 'student']

// Keep counts in plain text and hide the decorative bar from assistive technology.
function HorizontalBars({ rows }) {
  const max = Math.max(1, ...rows.map(row => row.count))
  return <ul className="lh-admin-bars">{rows.map(({ label, count }, index) => (
    <li key={index}><span>{label}</span>
      <div className="lh-admin-track" aria-hidden="true"><div style={{ width: (count / max * 100) + '%' }} /></div>
      <span>{formatNumber(count)}</span>
    </li>
  ))}</ul>
}

// The hidden table exposes the same dates and counts as the chart.
function DailyEnrollments({ days }) {
  const max = Math.max(1, ...days.map(day => day.count))
  return <>
    <div className="lh-admin-days" aria-hidden="true">{days.map(({ date, count }) => (
      <div className="lh-admin-day" key={date}>
        <div className="lh-admin-column">
          <div className="lh-admin-column-fill" style={{ height: (count / max * 100) + '%' }}><span>{formatNumber(count)}</span></div>
        </div>
        <span>{formatWeekday(date)}</span>
      </div>
    ))}</div>
    <table className="visually-hidden">
      <caption>Enrollments in the last 7 days</caption>
      <thead><tr><th scope="col">Date (PKT)</th><th scope="col">Enrollments</th></tr></thead>
      <tbody>{days.map(({ date, count }) => <tr key={date}><td>{formatDate(date)}</td><td>{formatNumber(count)}</td></tr>)}</tbody>
    </table>
  </>
}

// Audit activity can load and retry independently of the enrollment charts.
export default function AdminDashboard() {
  usePageTitle('Overview')
  const analytics = useHomeData(getAnalytics)
  const activity = useHomeData(getAuditLogs)
  const data = analytics.data
  const logs = activity.data?.logs.slice(0, 10)
  return <div className="lh-admin-page lh-admin-overview">
    <PageHeader title="Overview" />
    {analytics.loading && <LoadingState />}
    {analytics.error && <ErrorState message={analytics.error} onRetry={analytics.retry} />}
    {data && <>
      <div className="lh-admin-totals">
        <StatRow>
          <StatItem label="Users" value={data.totals.users} />
          <StatItem label="Courses" value={data.totals.courses} />
          <StatItem label="Enrollments" value={data.totals.enrollments} />
        </StatRow>
        <dl className="lh-admin-summary">
          <div><dt>Lessons</dt><dd>{formatNumber(data.totals.lessons)}</dd></div>
          <div><dt>Average progress</dt><dd>{data.averageProgress}%</dd></div>
        </dl>
      </div>
      <div className="lh-admin-chart-pair">
        <section><h2>Users by role</h2>
          <HorizontalBars rows={roles.map(label => ({ label, count: data.usersByRole[label] }))} />
        </section>
        <section><h2>Top courses</h2>
          {data.topCourses.length ? <HorizontalBars rows={data.topCourses.slice(0, 5).map(course => ({
            label: course.title, count: course.enrollments,
          }))} /> : <p>No course enrollments yet. Check back after students enroll.</p>}
        </section>
      </div>
      <section className="lh-admin-panel"><h2>Enrollments in the last 7 days</h2>
        <DailyEnrollments days={data.enrollmentsLast7Days} />
      </section>
    </>}
    <section className="lh-admin-panel"><h2>Recent admin activity</h2>
      {activity.loading && <LoadingState variant="table" />}
      {activity.error && <ErrorState message={activity.error} onRetry={activity.retry} />}
      {logs?.length === 0 && <p>No admin activity yet. Changes to users and courses will appear here.</p>}
      {logs?.length > 0 && <AdminTable label="Recent admin activity" columns={['Who', 'What', 'When']}>
        {logs.map(log => <tr key={log._id}>
          <td>{log.actor.name}</td><td>{log.details || log.action.replaceAll('_', ' ')}</td>
          <td><time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time></td>
        </tr>)}
      </AdminTable>}
    </section>
  </div>
}
