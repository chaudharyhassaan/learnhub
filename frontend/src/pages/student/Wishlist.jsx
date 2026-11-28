import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import CourseCard from '../../components/common/CourseCard'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { getWishlist } from '../../services/courseV2Service'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from '../public/useHomeData'

export default function Wishlist() {
  usePageTitle('Wishlist')
  const result = useHomeData(getWishlist)
  return <div className="lh-tool-page">
    <PageHeader title="Wishlist" description="Return to the courses you saved." />
    {result.loading && <LoadingState variant="cards" />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data?.courses.length === 0 && <div><p>No courses saved yet.</p>
      <Link className="btn btn-outline-primary" to="/dashboard/student/browse">Browse Courses</Link></div>}
    <div className="lh-v2-cards">{result.data?.courses.map(course =>
      <CourseCard course={course} browse key={course._id} onWishlistChange={result.retry} />)}</div>
  </div>
}
