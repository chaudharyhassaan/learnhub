import usePageTitle from '../../utils/usePageTitle'
import CourseEditor from './CourseEditor'
import '../../styles/instructor.css'

export default function NewCourse() {
  usePageTitle('Create course')
  return <CourseEditor />
}
