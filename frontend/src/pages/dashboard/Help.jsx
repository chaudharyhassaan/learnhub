import Accordion from 'react-bootstrap/Accordion'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import usePageTitle from '../../utils/usePageTitle'
import './tools.css'

const topics = [
  ['How do I change my password?', 'Open Settings and enter your current password and a new password.'],
  ['Where can I find my messages?', 'Open Inbox from the dashboard sidebar.'],
  ['Why is a lesson file unavailable?', 'Refresh the lesson first. If the file is still missing, ask the instructor to upload it again.'],
  ['Will I be charged at checkout?', 'LearnHub uses demo checkout for courses priced in PKR. No money is charged, and you do not need to enter any payment details.'],
]

export default function Help() {
  usePageTitle('Help & Support')
  return <div className="lh-tool-page">
    <PageHeader title="Help & Support" />
    <Accordion>{topics.map(([question, answer], index) => <Accordion.Item key={question} eventKey={String(index)}>
      <Accordion.Header>{question}</Accordion.Header><Accordion.Body>{answer}</Accordion.Body>
    </Accordion.Item>)}</Accordion>
    <Link className="btn btn-text lh-fit-button" to="/information/privacy">Privacy and site information</Link>
    <section aria-labelledby="support-contact">
      <h2 id="support-contact">Contact support</h2>
      <div className="lh-v2-actions">
        <a className="btn btn-text" href="mailto:hassaanchaudhary2007@gmail.com">hassaanchaudhary2007@gmail.com</a>
        <a className="btn btn-text" href="tel:+923014150054">+92 3014150054</a>
      </div>
    </section>
  </div>
}
