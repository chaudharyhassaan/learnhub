import Accordion from 'react-bootstrap/Accordion'
import { NavLink, useParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import { useAuth } from '../../context/AuthContext'
import usePageTitle from '../../utils/usePageTitle'
import './siteInformation.css'

const topics = {
  privacy: {
    label: 'Privacy',
    title: 'How LearnHub uses your data',
    items: [
      ['Account details', 'LearnHub saves your name, email, account role and any profile headline you add. Your password is stored as a hash.'],
      ['Learning activity', 'Your account stores enrollments, progress, and the work you submit. Instructors use this information to teach and evaluate students in their courses.'],
      ['Messages and reviews', 'Inbox messages are available to conversation participants. Reviews can be read on the course page, so keep private details out of review comments.'],
      ['Questions about your data', 'You can edit your profile and password in Settings. Contact support for questions about a record you cannot update yourself.'],
    ],
  },
  use: {
    label: 'Site use',
    title: 'Using LearnHub',
    items: [
      ['Your account', 'Keep your login private and sign out after using a shared device. Use a separate account for each person.'],
      ['Course content', 'Upload and share material you have permission to use. Keep private information out of public course descriptions, thumbnails and reviews.'],
    ],
  },
  storage: {
    label: 'Browser storage',
    title: 'Browser storage and external content',
    items: [
      ['Stay signed in', 'LearnHub stores the sign-in token in browser storage so your session can resume when the page reloads. Signing out removes that token from this browser.'],
      ['Content from other sites', 'Some courses use externally hosted thumbnails or link to other websites. Those sites can apply their own privacy and browser storage settings.'],
      ['Voice search', 'Using the microphone in dashboard search requires browser permission and uses your browser’s speech recognition. You can always type instead.'],
    ],
  },
  payments: {
    label: 'Demo checkout',
    title: 'Demo payments and refunds',
    items: [
      ['What checkout does', 'Demo checkout adds selected courses to your account and records a demo order. LearnHub collects no payment details and charges no money.'],
      ['Refunds and mistakes', 'A demo order has no charge to refund. If a course was added by mistake or did not appear after checkout, contact support.'],
    ],
  },
}

// Direct links let visitors find the relevant information from sign-up, help, or checkout.
export default function SiteInformation() {
  const { topic } = useParams()
  const { user } = useAuth()
  const current = Object.hasOwn(topics, topic) ? topic : 'privacy'
  const { label, title, items } = topics[current]
  usePageTitle(label)

  return <div className="lh-site-info">
    <PageHeader title="Site information" description="How LearnHub handles accounts, content and demo checkout." />
    <div className="lh-site-info-grid">
      <nav aria-label="Site information topics">
        {Object.entries(topics).map(([id, section]) => <NavLink key={id}
          className={id === current ? 'lh-site-info-active' : undefined}
          aria-current={id === current ? 'page' : undefined}
          to={'/information/' + id}>{section.label}</NavLink>)}
      </nav>
      <section aria-labelledby="site-info-topic">
        <h2 id="site-info-topic">{title}</h2>
        <Accordion key={current} defaultActiveKey="0">
          {items.map(([question, answer], index) => <Accordion.Item key={question} eventKey={String(index)}>
            <Accordion.Header>{question}</Accordion.Header>
            <Accordion.Body>{answer}</Accordion.Body>
          </Accordion.Item>)}
        </Accordion>
        <div className="lh-site-info-actions">
          {user && current === 'privacy' && <NavLink className="btn btn-outline-primary" to="/dashboard/settings">
            Open account settings
          </NavLink>}
          <a className="btn btn-text" href="mailto:hassaanchaudhary2007@gmail.com">Email support</a>
        </div>
      </section>
    </div>
  </div>
}
