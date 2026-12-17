import { useCallback, useState } from 'react'
import ConfirmModal from '../../components/common/ConfirmModal'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import PrivateFileLink from '../../components/common/PrivateFileLink'
import { createAssignment, deleteAssignment, getAssignments, getSubmissions, gradeSubmission, updateAssignment } from '../../services/instructorV2Service'
import { getSubmissionAccess } from '../../services/learningV2Service'
import { formatDateTime, toIsoDate, toLocalInput } from '../../utils/locale'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'
import CourseWorkPage from './CourseWorkPage'

function AssignmentEditor({ assignment, courseId, saved, close }) {
  const action = useDashboardAction()
  return <form className="card lh-v2-content lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const payload = { ...fields, dueAt: toIsoDate(fields.dueAt), maxScore: Number(fields.maxScore) }
    action.run(() => assignment ? updateAssignment(assignment._id, payload) : createAssignment(courseId, payload),
      'Assignment saved.', saved)
  }}>
    <h2>{assignment ? 'Edit assignment' : 'Create assignment'}</h2>
    <FormField label="Title" name="title" minLength={2} maxLength={120} required defaultValue={assignment?.title} error={action.fields.title} />
    <FormField label="Description" name="description" as="textarea" maxLength={1000}
      defaultValue={assignment?.description} error={action.fields.description} />
    <FormField label="Due date (PKT)" name="dueAt" type="datetime-local" required defaultValue={toLocalInput(assignment?.dueAt)} error={action.fields.dueAt} />
    <FormField label="Maximum score" name="maxScore" type="number" min={1} max={10000} step="any" required
      defaultValue={assignment?.maxScore ?? 100} error={action.fields.maxScore} />
    {action.error?.message && <p role="alert" className="lh-error">{action.error.message}</p>}
    <div className="lh-v2-actions"><button className="btn btn-text" type="button" onClick={close} disabled={action.busy}>Cancel</button>
      <ProgressButton className="btn-primary" type="submit" loading={action.busy}>Save assignment</ProgressButton></div>
  </form>
}

function GradeForm({ submission, maximum, saved }) {
  const action = useDashboardAction()
  return <form className="lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const { score, feedback } = Object.fromEntries(new FormData(event.currentTarget))
    action.run(() => gradeSubmission(submission._id, { score: Number(score), feedback }), 'Grade saved.', saved)
  }}>
    <FormField label={'Score out of ' + maximum} name="score" type="number" min={0} max={maximum} step="any"
      required defaultValue={submission.score} error={action.fields.score} />
    <FormField label="Feedback" name="feedback" as="textarea" maxLength={500} defaultValue={submission.feedback} error={action.fields.feedback} />
    <ProgressButton className="btn-outline-primary lh-fit-button" loading={action.busy} type="submit">Save grade</ProgressButton>
  </form>
}

function SubmissionTable({ assignment }) {
  const load = useCallback(() => getSubmissions(assignment._id), [assignment._id])
  const result = useHomeData(load)
  if (result.loading) return <LoadingState variant="table" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  if (!result.data.submissions.length) return <p>No submissions yet.</p>
  return <div className="lh-tool-table" tabIndex={0} role="region" aria-label="Assignment submissions">
    <table className="table"><thead><tr>{['Student', 'Response', 'Grade'].map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{result.data.submissions.map(submission => <tr key={submission._id}>
        <th scope="row">{submission.student?.name || 'Learner'}<br /><small>{formatDateTime(submission.updatedAt)}</small></th>
        <td><p className="lh-v2-response">{submission.text}</p>
          {submission.hasFile && <><p>{submission.originalName}</p><PrivateFileLink id={submission._id} load={getSubmissionAccess} /></>}</td>
        <td><GradeForm submission={submission} maximum={assignment.maxScore} saved={result.retry} /></td>
      </tr>)}</tbody>
    </table>
  </div>
}

// Keep the submission table local to its assignment and refresh it after grading.
function Assignments({ course }) {
  const load = useCallback(() => getAssignments(course._id), [course._id])
  const result = useHomeData(load)
  const [editor, setEditor] = useState(null)
  const [pending, setPending] = useState(null)
  const [submissions, setSubmissions] = useState('')
  const action = useDashboardAction()
  function saved() { setEditor(null); result.retry() }
  return <div className="lh-v2-section">
    <div><button className="btn btn-primary" type="button" onClick={() => setEditor({})}>Create assignment</button></div>
    {editor && <AssignmentEditor key={editor._id || 'new'} courseId={course._id} assignment={editor._id ? editor : undefined}
      saved={saved} close={() => setEditor(null)} />}
    {result.loading && <LoadingState />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data?.assignments.length === 0 && <p>No assignments yet. Create one for this course.</p>}
    {result.data?.assignments.map(assignment => <article className="card lh-v2-content lh-v2-section" key={assignment._id}>
      <h2>{assignment.title}</h2><p>Due {formatDateTime(assignment.dueAt)} · {assignment.submissionCount} submissions</p>
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-outline-primary" onClick={() => setEditor(assignment)}>Edit assignment</button>
        <button type="button" className="btn btn-text" aria-expanded={submissions === assignment._id} onClick={() =>
          setSubmissions(submissions === assignment._id ? '' : assignment._id)}>Submissions</button>
        <button type="button" className="btn btn-text" onClick={() => setPending(assignment)}>Delete</button>
      </div>
      {submissions === assignment._id && <SubmissionTable assignment={assignment} />}
    </article>)}
    <ConfirmModal show={Boolean(pending)} title="Delete assignment?" message="This removes the assignment and all submissions."
      loading={action.busy} onCancel={() => setPending(null)}
      onConfirm={() => action.run(() => deleteAssignment(pending._id), 'Assignment deleted.', () => {
        if (editor?._id === pending._id) setEditor(null)
        setPending(null)
        result.retry()
      })} />
  </div>
}

export default function InstructorAssignments() {
  return <CourseWorkPage title="Assignments" description="Manage coursework and grades.">
    {course => <Assignments course={course} key={course._id} />}
  </CourseWorkPage>
}
import ProgressButton from '../../components/common/ProgressButton'
