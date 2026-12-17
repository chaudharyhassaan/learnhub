import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoadingState from '../../components/common/LoadingState'
import ProgressButton from '../../components/common/ProgressButton'
import ErrorState from '../../components/common/ErrorState'
import { getMyQuizzes, submitQuiz } from '../../services/learningV2Service'
import { formatDateTime } from '../../utils/locale'
import useDashboardAction from '../dashboard/useDashboardAction'
import useHomeData from '../public/useHomeData'

function QuizRunner({ quiz, close }) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [result, setResult] = useState(null)
  const action = useDashboardAction()
  const question = quiz.questions[index]
  const last = index === quiz.questions.length - 1
  if (result) return <section className="card lh-v2-content lh-v2-section">
    <h2>{quiz.title}</h2><p role="status">Score {result.score}% · {result.passed ? 'Passed' : 'Try again'}</p>
    <ol>{quiz.questions.map((item, i) => <li key={i}><strong>{item.text}</strong>
      <p>Your answer: {item.options[answers[i]]}<br />Correct answer: {item.options[result.correctIndexes[i]]}</p>
    </li>)}</ol>
    <button className="btn btn-primary lh-fit-button" type="button" onClick={close}>Back to quizzes</button>
  </section>
  return <section className="card lh-v2-content lh-v2-section">
    <h2>{quiz.title}</h2>
    <p aria-live="polite">Question {index + 1} of {quiz.questions.length}</p>
    <form className="lh-v2-section" onSubmit={event => {
      event.preventDefault()
      if (answers[index] === undefined) return
      if (!last) { setIndex(index + 1); return }
      action.run(() => submitQuiz(quiz._id, answers), '', setResult)
    }}>
      <fieldset><legend>{question.text}</legend>
        {question.options.map((option, i) => <label className="lh-v2-check" key={i}>
          <input type="radio" name="answer" checked={answers[index] === i} disabled={action.busy}
            onChange={() => setAnswers(previous => { const next = [...previous]; next[index] = i; return next })} />
          {option}
        </label>)}
      </fieldset>
      {action.error?.message && <p className="lh-error" role="alert">{action.error.message}</p>}
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-outline-primary" onClick={close}>Exit quiz</button>
        <button type="button" className="btn btn-text" onClick={() => setIndex(index - 1)} disabled={index === 0 || action.busy}>Previous</button>
        <ProgressButton type="submit" className="btn-primary" disabled={answers[index] === undefined}
          loading={action.busy} loadingLabel="Submitting...">{last ? 'Submit quiz' : 'Next question'}</ProgressButton>
      </div>
    </form>
  </section>
}

// Answer feedback is taken from the submit response, never from the list response.
export default function StudentQuizzes() {
  const quizzes = useHomeData(getMyQuizzes)
  const [active, setActive] = useState(null)
  if (active) return <QuizRunner quiz={active} close={() => { setActive(null); quizzes.retry() }} />
  if (quizzes.loading) return <LoadingState />
  if (quizzes.error) return <ErrorState message={quizzes.error} onRetry={quizzes.retry} />
  if (!quizzes.data.quizzes.length) return <p>No quizzes available. Check your courses for upcoming work.</p>
  return <div className="lh-v2-section">{quizzes.data.quizzes.map(quiz => <article className="card lh-v2-content" key={quiz._id}>
    <h2>{quiz.title}</h2>
    <p><Link to={'/courses/' + quiz.course._id}>{quiz.course.title}</Link>{quiz.dueAt && ' · Due ' + formatDateTime(quiz.dueAt)}</p>
    <p>{quiz.questions.length} questions · Pass mark {quiz.passMark}%</p>
    {quiz.bestAttempt && <p>Best attempt {quiz.bestAttempt.score}% · {quiz.bestAttempt.passed ? 'Passed' : 'Try again'}</p>}
    <div><button className="btn btn-primary" type="button" onClick={() => setActive(quiz)}>
      {quiz.bestAttempt ? 'Retake quiz' : 'Start quiz'}
    </button></div>
  </article>)}</div>
}
