import { Link, NavLink, useParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import SlidingTabs from '../../components/common/SlidingTabs'
import { getStudentTracking } from '../../services/learningV2Service'
import { formatDateTime } from '../../utils/locale'
import usePageTitle from '../../utils/usePageTitle'
import LearningPaths from '../dashboard/LearningPaths'
import useHomeData from '../public/useHomeData'

const headers = ['Course', 'Progress', 'Learning time', 'Quiz average', 'Assignments', 'Last accessed']
function Courses() {
  const result = useHomeData(getStudentTracking)
  if (result.loading) return <LoadingState variant="table" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  if (!result.data.courses.length) return <p>Enroll in a course to begin tracking your learning.</p>
  return <div className="lh-tool-table" tabIndex={0} role="region" aria-label="My course tracking">
    <table className="table">
      <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
      <tbody>{result.data.courses.map(item => <tr key={item.course._id}>
        <th scope="row"><Link to={'/courses/' + item.course._id}>{item.course.title}</Link></th>
        <td>{item.progress}%</td><td>{Math.round(item.totalSeconds / 60)} min</td><td>{item.quizAverage}%</td>
        <td>{item.assignmentsSubmitted} / {item.assignmentsTotal}</td><td>{item.lastAccessedAt ? formatDateTime(item.lastAccessedAt) : 'Not yet'}</td>
      </tr>)}</tbody>
    </table>
  </div>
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
