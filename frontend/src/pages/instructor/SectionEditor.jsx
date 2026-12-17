import { useState } from 'react'
import ConfirmModal from '../../components/common/ConfirmModal'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import ToggleSwitch from '../../components/common/ToggleSwitch'
import RangeField from '../../components/common/RangeField'
import ProgressButton from '../../components/common/ProgressButton'
import { createLesson, deleteLesson } from '../../services/lessonService'
import { deleteSection, getLibraryFiles, reorderLessons, updateLesson, updateSection } from '../../services/courseV2Service'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'
import AddLessonForm from './AddLessonForm'

function LibraryPicker({ course, section, onChange }) {
  const files = useHomeData(getLibraryFiles)
  const action = useDashboardAction()
  const [selected, setSelected] = useState('')
  if (files.loading) return <LoadingState count={1} />
  if (files.error) return <ErrorState message={files.error} onRetry={files.retry} />
  const owned = files.data.files.filter(file => file.instructor === course.instructor?._id)
  if (!owned.length) return <p>No files available. Upload a file in Files and Folders first.</p>
  return <form onSubmit={event => {
    event.preventDefault()
    if (!selected) return
    const file = owned.find(item => item._id === selected)
    const data = new FormData()
    data.set('title', file.originalName.slice(0, 120).padEnd(2, '_'))
    data.set('libraryFileId', selected)
    if (section) data.set('sectionId', section)
    action.run(() => createLesson(course._id, data), 'Library file attached.', onChange)
  }}>
    <FormField label="Library file" as="select" value={selected} onChange={event => setSelected(event.target.value)}>
      <option value="">Choose a file</option>
      {owned.map(file => <option key={file._id} value={file._id}>{file.originalName}</option>)}
    </FormField>
    <ProgressButton className="btn-outline-primary" type="submit" disabled={!selected} loading={action.busy}>Attach file</ProgressButton>
  </form>
}

export function LessonRows({ lessons, sections, sectionId, onChange }) {
  const action = useDashboardAction()
  const [pending, setPending] = useState(null)
  function move(index, step) {
    const ids = lessons.map(item => item._id)
    const [id] = ids.splice(index, 1)
    ids.splice(index + step, 0, id)
    action.run(() => reorderLessons(sectionId, ids), 'Lesson order saved.', onChange)
  }
  return <>
    {!lessons.length && <p>No lessons in this section.</p>}
    <ul className="lh-dashboard-list">{lessons.map((lesson, index) => <li className="lh-v2-lesson-row" key={lesson._id}>
      <div><strong>{lesson.title}</strong><p>{lesson.type} · {lesson.durationMinutes || 0} min</p></div>
      <div className="lh-v2-actions">
        <ToggleSwitch disabled={action.busy} checked={Boolean(lesson.isPreview)}
          label={'Preview: ' + lesson.title}
          onChange={() => action.run(() => updateLesson(lesson._id, { isPreview: !lesson.isPreview }), 'Preview updated.', onChange)} />
        <details><summary>Edit lesson</summary>
          <form className="lh-v2-section" onSubmit={event => {
            event.preventDefault()
            const values = Object.fromEntries(new FormData(event.currentTarget))
            action.run(() => updateLesson(lesson._id, { title: values.title, durationMinutes: Number(values.durationMinutes),
              sectionId: values.sectionId || null }), 'Lesson updated.', onChange)
          }}>
            <FormField label="Title" name="title" required minLength={2} maxLength={120} defaultValue={lesson.title} />
            <RangeField label="Duration (minutes)" name="durationMinutes" required min={0} max={600} step={1} unit="min" defaultValue={lesson.durationMinutes || 0} />
            <FormField label="Section" as="select" name="sectionId" defaultValue={sectionId || ''}>
              <option value="">Unsectioned</option>{sections.map(item => <option value={item._id} key={item._id}>{item.title}</option>)}
            </FormField>
            <ProgressButton className="btn-outline-primary" type="submit" loading={action.busy}>Save lesson</ProgressButton>
          </form>
        </details>
        {sectionId && <>
          <button className="btn btn-text" type="button" disabled={action.busy || index === 0}
            onClick={() => move(index, -1)} aria-label={'Move ' + lesson.title + ' up'}>Up</button>
          <button className="btn btn-text" type="button" disabled={action.busy || index === lessons.length - 1}
            onClick={() => move(index, 1)} aria-label={'Move ' + lesson.title + ' down'}>Down</button>
        </>}
        <button className="btn btn-text" type="button" onClick={() => setPending(lesson)}>Remove</button>
      </div>
    </li>)}</ul>
    <ConfirmModal show={Boolean(pending)} title="Remove lesson?" message="This removes the lesson from the course."
      onCancel={() => setPending(null)} loading={action.busy}
      onConfirm={() => action.run(() => deleteLesson(pending._id), 'Lesson removed.', () => { setPending(null); onChange() })} />
  </>
}

// Retain a local history while the instructor edits section text.
export default function SectionEditor({ course, section, sections, onSaved, onChange, onRemoved }) {
  const [history, setHistory] = useState({ snapshots: [{ title: section.title, description: section.description || '' }], position: 0 })
  const [panel, setPanel] = useState('')
  const [confirm, setConfirm] = useState(false)
  const action = useDashboardAction()
  const draft = history.snapshots[history.position]
  function field(name, value) {
    setHistory(current => ({
      snapshots: [...current.snapshots.slice(0, current.position + 1), { ...current.snapshots[current.position], [name]: value }],
      position: current.position + 1,
    }))
  }
  const step = offset => setHistory(current => ({ ...current, position: current.position + offset }))
  return <section className="lh-v2-section">
    <div className="lh-v2-actions">
      <button className="btn btn-outline-primary" type="button" disabled={history.position === 0} onClick={() => step(-1)}>Undo</button>
      <button className="btn btn-outline-primary" type="button" disabled={history.position >= history.snapshots.length - 1} onClick={() => step(1)}>Redo</button>
      <button className="btn btn-text" type="button" aria-expanded={panel === 'settings'}
        onClick={() => setPanel(panel === 'settings' ? '' : 'settings')}>Settings</button>
    </div>
    {panel === 'settings' && <div><p>Edit the title below to rename this section.</p>
      <button className="btn btn-text" type="button" onClick={() => setConfirm(true)}>Delete section</button></div>}
    <form id="v2-section-form" className="lh-v2-section" onSubmit={event => {
      event.preventDefault()
      action.run(async () => {
        await updateSection(section._id, draft)
        await onSaved()
      }, 'Section saved.')
    }}>
      <FormField label="Section title" value={draft.title} minLength={2} maxLength={80} required
        error={action.fields.title} onChange={event => field('title', event.target.value)} />
      <FormField label="Section description" as="textarea" value={draft.description} maxLength={1000}
        error={action.fields.description} onChange={event => field('description', event.target.value)} />
    </form>
    {action.error?.message && <p role="alert" className="lh-error">{action.error.message}</p>}
    <h2>Content</h2>
    <LessonRows lessons={section.lessons} sections={sections} sectionId={section._id} onChange={onChange} />
    <div className="lh-v2-actions">
      <button className="btn btn-outline-primary" type="button" aria-expanded={panel === 'add'}
        onClick={() => setPanel(panel === 'add' ? '' : 'add')}>Add Content</button>
      <button className="btn btn-outline-primary" type="button" aria-expanded={panel === 'library'}
        onClick={() => setPanel(panel === 'library' ? '' : 'library')}>Library</button>
    </div>
    {panel === 'add' && <AddLessonForm courseId={course._id} sectionId={section._id} onAdded={onChange} />}
    {panel === 'library' && <LibraryPicker course={course} section={section._id} onChange={onChange} />}
    <ConfirmModal show={confirm} title="Delete section?" message="Move or remove any lessons first." onCancel={() => setConfirm(false)}
      loading={action.busy} onConfirm={() => action.run(() => deleteSection(section._id), 'Section deleted.', onRemoved)} />
  </section>
}
