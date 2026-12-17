import { useCallback, useState } from 'react'
import ConfirmModal from '../../components/common/ConfirmModal'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { getContent } from '../../services/courseV2Service'
import { createQuiz, deleteQuiz, getQuizAttempts, getQuizzes, updateQuiz } from '../../services/instructorV2Service'
import { formatDateTime, toIsoDate, toLocalInput } from '../../utils/locale'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'
import CourseWorkPage from './CourseWorkPage'

const blankQuestion = () => ({ text: '', options: ['', ''], correctIndex: 0 })

function QuizEditor({ courseId, quiz, saved, close }) {
  const [questions, setQuestions] = useState(quiz?.questions || [blankQuestion()])
  const action = useDashboardAction()
  const loadContent = useCallback(() => getContent(courseId), [courseId])
  const content = useHomeData(loadContent)
  function edit(index, change) {
    setQuestions(current => current.map((item, i) => i === index ? change(item) : item))
  }
  function removeOption(index, optionIndex) {
    edit(index, item => ({
      ...item, options: item.options.filter((_, i) => i !== optionIndex),
      correctIndex: item.correctIndex === optionIndex ? 0 : item.correctIndex - Number(item.correctIndex > optionIndex),
    }))
  }

  return <form className="card lh-v2-content lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const payload = { title: values.title, dueAt: toIsoDate(values.dueAt), passMark: Number(values.passMark),
      sectionId: values.sectionId || null, questions }
    action.run(() => quiz ? updateQuiz(quiz._id, payload) : createQuiz(courseId, payload), 'Quiz saved.', saved)
  }}>
    <h2>{quiz ? 'Edit quiz' : 'Create quiz'}</h2>
    <FormField label="Title" name="title" required minLength={2} maxLength={120} defaultValue={quiz?.title} error={action.fields.title} />
    <div className="lh-v2-filters">
      <FormField label="Due date (optional, PKT)" name="dueAt" type="datetime-local" defaultValue={toLocalInput(quiz?.dueAt)} error={action.fields.dueAt} />
      <FormField label="Pass mark (%)" name="passMark" type="number" step="any" min={0} max={100} defaultValue={quiz?.passMark ?? 60}
        required error={action.fields.passMark} />
      <FormField label="Section (optional)" name="sectionId" as="select" defaultValue={quiz?.section || ''}
        disabled={content.loading || Boolean(content.error)} error={action.fields.sectionId}>
        <option value="">Unsectioned</option>
        {quiz?.section && !content.data?.sections.some(section => section._id === quiz.section) &&
          <option value={quiz.section}>Current section</option>}
        {content.data?.sections.map(section => <option value={section._id} key={section._id}>{section.title}</option>)}
      </FormField>
    </div>
    {content.error && <ErrorState message={content.error} onRetry={content.retry} />}
    {questions.map((question, index) => <fieldset className="lh-v2-fieldset" key={index}>
      <legend>Question {index + 1}</legend>
      <FormField label="Question text" value={question.text} required minLength={3} maxLength={300}
        onChange={event => edit(index, item => ({ ...item, text: event.target.value }))} />
      {question.options.map((option, optionIndex) => <div className="lh-v2-option" key={optionIndex}>
        <label className="lh-v2-check"><input type="radio" name={'correct-' + index} checked={question.correctIndex === optionIndex}
          onChange={() => edit(index, item => ({ ...item, correctIndex: optionIndex }))} />
          <span>Correct <span className="visually-hidden">option {optionIndex + 1}</span></span>
        </label>
        <FormField label={'Option ' + (optionIndex + 1)} value={option} required maxLength={300}
          onChange={event => edit(index, item => ({ ...item, options: item.options.map((value, i) => i === optionIndex ? event.target.value : value) }))} />
        <button className="btn btn-text" type="button" disabled={question.options.length <= 2}
          onClick={() => removeOption(index, optionIndex)} aria-label={'Remove option ' + (optionIndex + 1)}>Remove</button>
      </div>)}
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-outline-primary" disabled={question.options.length >= 5}
          onClick={() => edit(index, item => ({ ...item, options: [...item.options, ''] }))}>Add option</button>
        <button type="button" className="btn btn-text" disabled={questions.length <= 1}
          onClick={() => setQuestions(current => current.filter((_, i) => index !== i))}>Remove question</button>
      </div>
    </fieldset>)}
    {action.error?.message && <p className="lh-error" role="alert">{action.fields.questions || action.error.message}</p>}
    <div className="lh-v2-actions">
      <button type="button" className="btn btn-outline-primary" disabled={questions.length >= 20}
        onClick={() => setQuestions(current => [...current, blankQuestion()])}>Add question</button>
      <button type="button" className="btn btn-text" onClick={close} disabled={action.busy}>Cancel</button>
      <ProgressButton type="submit" className="btn-primary" loading={action.busy}
        disabled={content.loading || Boolean(content.error)}>Save quiz</ProgressButton>
    </div>
  </form>
}

function AttemptTable({ id }) {
  const load = useCallback(() => getQuizAttempts(id), [id])
  const result = useHomeData(load)
  if (result.loading) return <LoadingState variant="table" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  if (!result.data.attempts.length) return <p>No attempts yet.</p>
  return <div className="lh-tool-table" tabIndex={0} role="region" aria-label="Quiz attempts">
    <table className="table"><thead><tr>{['Student', 'Score', 'Result', 'Submitted'].map(header =>
      <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{result.data.attempts.map(attempt => <tr key={attempt._id}>
        <th scope="row">{attempt.student?.name || 'Learner'}</th><td>{attempt.score}%</td>
        <td>{attempt.passed ? 'Passed' : 'Needs another attempt'}</td><td>{formatDateTime(attempt.createdAt)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

// The course picker keeps authoring and attempts scoped to the selected course.
function Quizzes({ course }) {
  const load = useCallback(() => getQuizzes(course._id), [course._id])
  const result = useHomeData(load)
  const [editor, setEditor] = useState(null)
  const [pending, setPending] = useState(null)
  const [attempts, setAttempts] = useState('')
  const action = useDashboardAction()
  function saved() { setEditor(null); result.retry() }
  return <div className="lh-v2-section">
    <div><button className="btn btn-primary" type="button" onClick={() => setEditor({})}>Create quiz</button></div>
    {editor && <QuizEditor key={editor._id || 'new'} courseId={course._id} quiz={editor._id ? editor : undefined}
      saved={saved} close={() => setEditor(null)} />}
    {result.loading && <LoadingState />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data?.quizzes.length === 0 && <p>No quizzes yet. Create one for this course.</p>}
    {result.data?.quizzes.map(quiz => <article className="card lh-v2-content lh-v2-section" key={quiz._id}>
      <h2>{quiz.title}</h2><p>{quiz.questions.length} questions · {quiz.attemptCount} attempts · {Math.round(quiz.averageScore)}% average</p>
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-outline-primary" onClick={() => setEditor(quiz)}>Edit quiz</button>
        <button type="button" className="btn btn-text" aria-expanded={attempts === quiz._id} onClick={() =>
          setAttempts(attempts === quiz._id ? '' : quiz._id)}>Attempts</button>
        <button type="button" className="btn btn-text" onClick={() => setPending(quiz)}>Delete</button>
      </div>
      {attempts === quiz._id && <AttemptTable id={quiz._id} />}
    </article>)}
    <ConfirmModal show={Boolean(pending)} title="Delete quiz?" message="This removes the quiz and all attempts."
      loading={action.busy} onCancel={() => setPending(null)}
      onConfirm={() => action.run(() => deleteQuiz(pending._id), 'Quiz deleted.', () => {
        if (editor?._id === pending._id) setEditor(null)
        setPending(null)
        result.retry()
      })} />
  </div>
}

export default function InstructorQuizzes() {
  return <CourseWorkPage title="Quiz" description="Build quizzes and review attempts.">
    {course => <Quizzes course={course} key={course._id} />}
  </CourseWorkPage>
}
import ProgressButton from '../../components/common/ProgressButton'
