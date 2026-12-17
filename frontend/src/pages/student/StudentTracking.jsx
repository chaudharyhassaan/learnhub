import { Link, NavLink, useParams } from 'react-router-dom'
import { ArrowRight } from 'react-bootstrap-icons'
import CourseThumb from '../../components/common/CourseThumb'
import ProgressBar from '../../components/common/ProgressBar'
import PageHeader from '../../components/common/PageHeader'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import SlidingTabs from '../../components/common/SlidingTabs'
import { getStudentTracking } from '../../services/learningV2Service'
import { formatDateTime } from '../../utils/locale'
import usePageTitle from '../../utils/usePageTitle'
import LearningPaths from '../dashboard/LearningPaths'
import useHomeData from '../public/useHomeData'

// Put progress first while keeping each course's metrics together.
function Courses() {
  const result = useHomeData(getStudentTracking)
  if (result.loading) return <LoadingState variant="cards" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  if (!result.data.courses.length) return <p>Enroll in a course to begin tracking your learning.</p>
  return <ul className="lh-tracking-cards">
    {result.data.courses.map(item => <li key={item.course._id}>
      <article className="card lh-tracking-card">
        <header>
          <div className="lh-tracking-thumb"><CourseThumb title={item.course.title} thumbnail={item.course.thumbnail} /></div>
          <div>
            <h2>{item.course.title}</h2>
            <small>{item.lastAccessedAt ? 'Last opened ' + formatDateTime(item.lastAccessedAt) : 'No activity yet'}</small>
          </div>
        </header>
        <ProgressBar value={item.progress} label={item.course.title + ' progress'} />
        <dl className="lh-tracking-metrics">
          <div><dt>Learning time</dt><dd>{Math.round(item.totalSeconds / 60)} min</dd></div>
          <div><dt>Quiz average</dt><dd>{item.quizAverage}%</dd></div>
          <div><dt>Assignments</dt><dd>{item.assignmentsTotal ? item.assignmentsSubmitted + ' / ' + item.assignmentsTotal : 'None'}</dd></div>
        </dl>
        <Link className="btn btn-outline-primary lh-direction-link" to={'/learn/' + item.course._id}>
          {item.progress === 100 ? 'Review lessons' : item.lastAccessedAt || item.progress > 0 ? 'Continue learning' : 'Start learning'}
          <ArrowRight aria-hidden="true" />
        </Link>
      </article>
    </li>)}
  </ul>
}

export default function StudentTracking({ initialTab }) {
  const { tab } = useParams()
  const path = (initialTab || tab) === 'learning-path'
  usePageTitle('Track Progress')
  return <div className="lh-tool-page">
    <PageHeader title="Track Progress" description="See how far you have come in your courses." />
    <SlidingTabs label="Progress views">
      <NavLink end className={'btn btn-text' + (!path ? ' active' : '')} to="/dashboard/student/tracking">Courses</NavLink>
      <NavLink end className={'btn btn-text' + (path ? ' active' : '')} to="/dashboard/student/tracking/learning-path">Learning Path</NavLink>
      <Link className="btn btn-text" to="/dashboard/student/certificates">Certificates</Link>
    </SlidingTabs>
    {path ? <LearningPaths embedded /> : <Courses />}
  </div>
}
