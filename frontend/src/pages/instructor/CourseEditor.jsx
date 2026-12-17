import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'react-bootstrap-icons'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import ProgressButton from '../../components/common/ProgressButton'
import SectionList from '../../components/common/SectionList'
import { createCourse, updateCourse } from '../../services/courseService'
import { createSection, getContent, reorderSections, setCourseStatus } from '../../services/courseV2Service'
import { formatDate } from '../../utils/format'
import useHomeData from '../public/useHomeData'
import useDashboardAction from '../dashboard/useDashboardAction'
import CourseForm from './CourseForm'
import SectionEditor, { LessonRows } from './SectionEditor'
import AddLessonForm from './AddLessonForm'

const unavailable = async () => ({ sections: [], unsectioned: [] })

// Keep the general form and section navigation in one editor for new and saved courses.
export default function CourseEditor({ initial }) {
  const navigate = useNavigate()
  const [course, setCourse] = useState(initial)
  const [status, setStatus] = useState(initial?.status || 'draft')
  const [selected, setSelected] = useState('')
  const [outline, setOutline] = useState(null)
  const id = course?._id
  // Keep the current editor mounted while section and lesson mutations refresh the outline.
  const load = useCallback(async () => {
    const data = await (id ? getContent(id) : unavailable())
    setOutline(data)
    return data
  }, [id])
  const content = useHomeData(load)
  const action = useDashboardAction()
  const sections = outline?.sections || []
  const section = sections.find(item => item._id === selected)
  const canPublish = Boolean(outline?.unsectioned.length || sections.some(item => item.lessons.length))

  async function publishIfChanged(saved) {
    if (saved.status === status) return saved
    const result = await setCourseStatus(saved._id, status)
    return { ...saved, ...result.course, instructor: saved.instructor }
  }

  function saveGeneral(fields) {
    action.run(async () => {
      if (!id) return (await createCourse({ ...fields, status: 'draft' })).course
      const saved = (await updateCourse(id, fields)).course
      setCourse(saved)
      return publishIfChanged(saved)
    }, 'Course saved.', saved => {
      setCourse(saved)
      setStatus(saved.status)
      if (!id) navigate('/dashboard/instructor/courses/' + saved._id + '/edit', { replace: true })
    })
  }

  function addSection() {
    action.run(() => createSection(id, { title: 'New section' }), 'Section created.', response => {
      setSelected(response.section._id)
      content.retry()
    })
  }

  return <div className="lh-tool-page">
    <header className="lh-v2-toolbar">
      <Link className="btn btn-text" to="/dashboard/instructor/courses" aria-label="Back to My Courses"><ArrowLeft aria-hidden="true" /></Link>
      <div><h1 className="page-title">{course?.title || 'Create Course'}</h1>
        {course?.updatedAt && <small>Last saved: {formatDate(course.updatedAt)}</small>}</div>
      <div className="lh-v2-actions">
        {id && <Link className="btn btn-outline-primary" to={'/courses/' + id} target="_blank" rel="noopener">Preview</Link>}
        <FormField label="Visibility" as="select" value={status} disabled={!id || action.busy} onChange={event => setStatus(event.target.value)}>
          <option value="draft">Draft</option>
          <option value="published" disabled={!canPublish && course?.status !== 'published'}>Published</option>
        </FormField>
        <ProgressButton className="btn-primary" type="submit" form={section ? 'v2-section-form' : 'v2-course-form'}
          loading={action.busy} disabled={Boolean(selected && !section)}>Save</ProgressButton>
      </div>
    </header>
    {action.error?.message && <p role="alert" className="lh-error">{action.error.message}</p>}
    <div className="lh-v2-editor">
      <SectionList sections={sections} active={selected} onSelect={setSelected} onAdd={id ? addSection : undefined}
        updated={course?.updatedAt && formatDate(course.updatedAt)} busy={action.busy || content.loading}
        onReorder={ids => action.run(() => reorderSections(id, ids), 'Sections reordered.', content.retry)} />
      <div className="lh-v2-section">
        {content.error && <ErrorState message={content.error} onRetry={content.retry} />}
        {content.loading && selected && !section && <LoadingState />}
        {!selected && <>
          <CourseForm course={course} busy={action.busy} errors={action.fields} save={saveGeneral} />
          {id && outline && <details open={outline.unsectioned.length > 0}>
            <summary>Unsectioned lessons</summary>
            <LessonRows lessons={outline.unsectioned} sections={sections} onChange={content.retry} />
            <AddLessonForm courseId={id} onAdded={content.retry} />
          </details>}
        </>}
        {section && <SectionEditor key={section._id} course={course} section={section} sections={sections}
          onSaved={async () => { setCourse(await publishIfChanged(course)); content.retry() }}
          onChange={content.retry} onRemoved={() => { setSelected(''); content.retry() }} />}
      </div>
    </div>
  </div>
}
