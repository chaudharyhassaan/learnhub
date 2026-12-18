import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Book, Calendar3, CheckCircle, ClipboardCheck, Clock, QuestionCircle } from 'react-bootstrap-icons'
import BadgeIcon from '../../components/common/BadgeIcon'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import PageHeader from '../../components/common/PageHeader'
import { useAuth } from '../../context/AuthContext'
import { getStudentOverview } from '../../services/learningV2Service'
import { formatDateTime } from '../../utils/locale'
import usePageTitle from '../../utils/usePageTitle'
import Calendar from '../dashboard/Calendar'
import GroupCards from '../dashboard/GroupCards'
import useHomeData from '../public/useHomeData'
import EnrolledCourses from './EnrolledCourses'
import '../dashboard/overview.css'
import '../../styles/student.css'

function Statistics({ stats }) {
  const averageMinutes = Math.round(stats.learningSeconds / Math.max(1, stats.inProgress + stats.completed) / 60)
  const cards = [
    ['In Progress', stats.inProgress, Book], ['Completed', stats.completed, CheckCircle],
    ['Avg. Learning Time', averageMinutes + ' min per course', Clock],
    ['Certificates Earned', stats.certificates, Award],
  ]
  return <div className="lh-metric-grid">{cards.map(([label, value, Icon]) => <article className="card lh-metric" key={label}>
    <div><h3>{label}</h3><strong>{value}</strong></div>
    <Icon size={28} aria-hidden="true" />
  </article>)}</div>
}

function Achievements({ achievements }) {
  const [expanded, setExpanded] = useState(false)
  const { badges, leaderboard, points } = achievements
  return <section className="card lh-v2-content lh-v2-section">
    <div className="lh-section-heading"><h2>Achievements</h2><strong>{points} points</strong></div>
    <h3>Badges Earned</h3>
    <ul className="lh-v2-badges">{badges.map(badge => <BadgeIcon key={badge.key} badge={badge} />)}</ul>
    <div className="lh-section-heading"><h3>Leaderboard</h3>
      {leaderboard.rows.length > 0 && <button className="btn btn-text" type="button" aria-expanded={expanded}
        onClick={() => setExpanded(current => !current)}>{expanded ? 'Show less' : 'View All'}</button>}
    </div>
    {leaderboard.courseTitle ? <p>{leaderboard.courseTitle} · Your rank {leaderboard.me.rank ?? 'unranked'} · {leaderboard.me.points} points</p>
      : <p>Open an enrolled course to get started.</p>}
    {expanded && <ol className="lh-v2-leaderboard">{leaderboard.rows.map((row, index) =>
      <li key={index}>#{row.rank} {row.name} <strong>{row.points} points</strong></li>)}</ol>}
  </section>
}

const eventIcons = { quiz: QuestionCircle, assignment: ClipboardCheck, event: Calendar3 }
function Upcoming({ entries }) {
  return <section className="card lh-v2-content">
    <h2>Upcoming Events</h2>
    {!entries.length && <p>No upcoming coursework or events.</p>}
    <ul className="lh-dashboard-list">{entries.map((entry, index) => {
      const Icon = eventIcons[entry.type] || Calendar3
      return <li key={index}><Link className="btn btn-text lh-v2-upcoming" to={entry.link}>
        <Icon aria-hidden="true" /><span><strong>{entry.title}</strong><small>{entry.courseTitle} · {formatDateTime(entry.dueAt)}</small></span>
      </Link></li>
    })}</ul>
  </section>
}

// Calendar loading remains independent of the period selector.
export default function StudentDashboard() {
  usePageTitle('Student dashboard')
  const { user } = useAuth()
  const [period, setPeriod] = useState('week')
  const load = useCallback(() => getStudentOverview(period), [period])
  const result = useHomeData(load, undefined, { keepPrevious: true })
  const data = result.data
  return <div className="lh-overview-grid">
    <div className="lh-overview-main">
      <PageHeader title={'Welcome back, ' + user.name.trim().split(/\s+/)[0]} description="Pick up where you left off." />
      <section className="lh-v2-section lh-overview-stats"><div className="lh-section-heading"><h2>My Statistics</h2>
        <FormField label="Period" as="select" value={period} onChange={event => setPeriod(event.target.value)}>
          <option value="week">Last 7 days</option><option value="month">Last 30 days</option><option value="all">All time</option>
        </FormField>
      </div>
        {result.loading && <LoadingState variant="cards" count={4} />}
        {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
        {!result.loading && data && <Statistics stats={data.stats} />}
      </section>
      {data && <>
        <section className="lh-v2-section lh-overview-enrolled">
          <div className="lh-section-heading"><h2>My Courses</h2><Link className="btn btn-text" to="/dashboard/student/courses">View All</Link></div>
          {data.courses.length ? <EnrolledCourses courses={data.courses.map(course => ({ course, progress: course.progress }))} />
            : <div><p>No enrollments yet.</p><Link className="btn btn-outline-primary" to="/dashboard/student/browse">Browse Courses</Link></div>}
        </section>
        <Achievements achievements={data.achievements} />
        <section className="lh-v2-section">
          <div className="lh-section-heading"><h2>My Groups</h2><Link className="btn btn-text" to="/dashboard/student/groups">View All</Link></div>
          <GroupCards groups={data.groups} />
        </section>
      </>}
    </div>
    <aside className="lh-v2-section"><Calendar compact />{data && <Upcoming entries={data.upcoming} />}</aside>
  </div>
}
