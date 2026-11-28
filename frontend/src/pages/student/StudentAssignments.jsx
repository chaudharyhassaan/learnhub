import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import FormField from '../../components/common/FormField'
import ProgressBar from '../../components/common/ProgressBar'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { getMyAssignments, getSubmissionAccess, submitAssignment } from '../../services/learningV2Service'
import { getFileUrl } from '../../services/lessonService'
import { formatDate } from '../../utils/format'
import usePageTitle from '../../utils/usePageTitle'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'
import StudentQuizzes from './StudentQuizzes'

// Only authorized users can request a fresh signed link to a submitted file.
function FileLink({ id }) {
  const action = useDashboardAction()
  const [url, setUrl] = useState('')
  return <div className="lh-v2-actions">
    <button className="btn btn-outline-primary" type="button" disabled={action.busy}
      onClick={() => action.run(() => getSubmissionAccess(id), '', result => setUrl(result.fileUrl ? getFileUrl(result.fileUrl) : ''))}>
      {url ? 'Refresh file link' : 'Get submitted file link'}
    </button>
    {url && <a className="btn btn-text" href={url} target="_blank" rel="noopener noreferrer">Open file</a>}
  </div>
}

function SubmissionForm({ assignment, onSave }) {
  const action = useDashboardAction()
  const [progress, setProgress] = useState(null)
  const [invalid, setInvalid] = useState('')
  return <form className="lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const file = fields.get('file')
    const text = String(fields.get('text')).trim()
    if (file?.name && file.size > 50 * 1024 * 1024) { setInvalid('Choose a file no larger than 50 MB.'); return }
    if (!file?.name && !text) { setInvalid('Enter a response or attach a file.'); return }
    setInvalid('')
    if (!file?.name) fields.delete('file')
    fields.set('text', text)
    setProgress(file?.name ? 0 : null)
    action.run(() => submitAssignment(assignment._id, fields, event => {
      if (event.total) setProgress(100 * event.loaded / event.total)
    }), 'Assignment submitted.', onSave)
  }}>
    <FormField label="Your response" name="text" as="textarea" maxLength={2000} defaultValue={assignment.submission?.text} error={action.fields.text} />
    <FormField label="Attachment (optional)" name="file" type="file" accept=".pdf,.mp4,.png,.jpg,.jpeg"
      hint={assignment.submission?.hasFile ? 'Attach a file again to keep an attachment when resubmitting.' : 'PDF, MP4, PNG, or JPEG up to 50 MB.'}
      error={invalid || action.fields.file} />
    {action.busy && progress !== null && <ProgressBar value={progress} label="Uploading assignment" />}
    {action.error?.message && <p className="lh-error" role="alert">{action.error.message}</p>}
    <button type="submit" className="btn btn-primary lh-fit-button" disabled={action.busy}>
      {action.busy ? 'Submitting...' : assignment.submission ? 'Resubmit assignment' : 'Submit assignment'}
    </button>
  </form>
}

function Assignments() {
  const result = useHomeData(getMyAssignments)
  if (result.loading) return <LoadingState />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  if (!result.data.assignments.length) return <p>No assignments yet. Check your courses for upcoming work.</p>
  return <div className="lh-v2-section">{result.data.assignments.map(assignment =>
    <article className="card lh-v2-content lh-v2-section" key={assignment._id}>
      <div className="lh-section-heading"><h2>{assignment.title}</h2><span className="lh-level">{assignment.status}</span></div>
      <p><Link to={'/courses/' + assignment.course._id}>{assignment.course.title}</Link> · Due {formatDate(assignment.dueAt)}</p>
      {assignment.description && <p>{assignment.description}</p>}
      {assignment.submission?.hasFile && <FileLink id={assignment.submission._id} />}
      {assignment.status === 'graded' ? <div><strong>Grade {assignment.submission.score} / {assignment.maxScore}</strong>
        {assignment.submission.feedback && <p>{assignment.submission.feedback}</p>}</div> :
        <details><summary>{assignment.submission ? 'Edit submission' : 'Open submission form'}</summary>
          <SubmissionForm assignment={assignment} onSave={result.retry} /></details>}
    </article>
  )}</div>
}

export default function StudentAssignments() {
  usePageTitle('Assignments')
  const [params, setParams] = useSearchParams()
  const quizTab = params.get('tab') === 'quizzes'
  return <div className="lh-tool-page">
    <PageHeader title="Assignments" description="Submit course work and take quizzes." />
    <nav className="lh-v2-actions" aria-label="Coursework view">
      <button type="button" className="btn btn-outline-primary" aria-pressed={!quizTab} onClick={() => setParams({})}>Assignments</button>
      <button type="button" className="btn btn-outline-primary" aria-pressed={quizTab} onClick={() => setParams({ tab: 'quizzes' })}>Quizzes</button>
    </nav>
    {quizTab ? <StudentQuizzes /> : <Assignments />}
  </div>
}
