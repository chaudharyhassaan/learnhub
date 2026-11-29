import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Award } from 'react-bootstrap-icons'
import PageHeader from '../../components/common/PageHeader'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { getCertificates, getCertificate } from '../../services/learningV2Service'
import { formatDate } from '../../utils/format'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from '../public/useHomeData'

function PrintableCertificate({ id }) {
  const load = useCallback(() => getCertificate(id), [id])
  const result = useHomeData(load)
  if (result.loading) return <LoadingState />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  const { studentName, courseTitle, instructorName, completedAt, certificateCode } = result.data
  return <div className="lh-tool-page">
    <div className="lh-v2-actions lh-no-print">
      <Link className="btn btn-outline-primary" to="/dashboard/student/certificates">Back to certificates</Link>
      <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print certificate</button>
    </div>
    <article className="card lh-v2-certificate">
      <Award size={64} aria-hidden="true" />
      <p>LearnHub</p><h1>Certificate of Completion</h1>
      <p>LearnHub certifies that</p><h2>{studentName}</h2>
      <p>successfully completed</p><h2>{courseTitle}</h2>
      {instructorName && <p>Course instructor {instructorName}</p>}
      <p>Completed on {formatDate(completedAt)}</p>
      <p>Certificate code <strong>{certificateCode}</strong></p>
    </article>
  </div>
}

function CertificateList() {
  const result = useHomeData(getCertificates)
  return <div className="lh-tool-page">
    <PageHeader title="Certificates" description="View and print certificates for completed courses." />
    {result.loading && <LoadingState />}
    {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
    {result.data?.certificates.length === 0 && <p>Complete an eligible course to earn your first certificate.</p>}
    <ul className="lh-dashboard-list">{result.data?.certificates.map(certificate => <li key={certificate.courseId}>
      <div><strong>{certificate.courseTitle}</strong><p>{formatDate(certificate.completedAt)}</p></div>
      <Link className="btn btn-outline-primary" to={'/dashboard/student/certificates/' + certificate.courseId}>View certificate</Link>
    </li>)}</ul>
  </div>
}

export default function Certificates() {
  const { id } = useParams()
  usePageTitle(id ? 'Certificate of Completion' : 'Certificates')
  return id ? <PrintableCertificate id={id} /> : <CertificateList />
}
