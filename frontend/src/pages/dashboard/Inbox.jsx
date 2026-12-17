import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChatDots } from 'react-bootstrap-icons'
import Avatar from '../../components/common/Avatar'
import ProgressButton from '../../components/common/ProgressButton'
import PageHeader from '../../components/common/PageHeader'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import FormField from '../../components/common/FormField'
import { useAuth } from '../../context/AuthContext'
import { getContacts, getConversations, getThread, sendMessage } from '../../services/dashboardService'
import { formatDateTime } from '../../utils/locale'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from '../public/useHomeData'
import useDashboardAction from './useDashboardAction'
import './tools.css'

// Thread requests mark received messages as read. Refresh the sidebar once they load.
function Thread({ contactId, refresh }) {
  const { user } = useAuth()
  const load = useCallback(() => getThread(contactId), [contactId])
  const result = useHomeData(load)
  const [body, setBody] = useState('')
  const [sent, setSent] = useState([])
  const messagesPanel = useRef(null)
  const action = useDashboardAction()
  const thread = result.data
  useEffect(() => { if (thread) refresh() }, [thread, refresh])
  useEffect(() => {
    const panel = messagesPanel.current
    if (panel) panel.scrollTop = panel.scrollHeight
  }, [thread, sent])

  if (result.loading) return <LoadingState />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  const messages = [...thread.messages, ...sent]
  return <section className="lh-thread-content">
    <header className="lh-thread-heading"><Avatar name={thread.contact.name} />
      <div><h2>{thread.contact.name}</h2><small>{thread.contact.role}</small></div>
    </header>
    <div className="lh-thread-scroll" ref={messagesPanel} tabIndex={0} role="region" aria-label="Conversation messages">
      {messages.length ? <ul className="lh-message-thread" aria-live="polite">{messages.map(message => <li key={message._id}
        className={message.sender === user.id ? 'lh-own-message' : undefined}>
        <p>{message.body}</p><time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
      </li>)}</ul> : <p>Send a message to start the conversation.</p>}
    </div>
    <form className="lh-thread-compose" onSubmit={event => {
      event.preventDefault()
      if (body.trim()) action.run(() => sendMessage(contactId, body.trim()), '', ({ message }) => {
        setSent(current => [...current, message])
        setBody('')
        refresh()
      })
    }}>
      <FormField label="Message" as="textarea" rows={2} value={body} required maxLength={1000} disabled={action.busy}
        onChange={event => setBody(event.target.value)} error={action.fields.body} />
      {action.error && !action.fields.body && <p className="lh-error" role="alert">{action.error.message}</p>}
      <ProgressButton className="btn-primary" type="submit" loading={action.busy} disabled={!body.trim()}
        loadingLabel="Sending...">Send message</ProgressButton>
    </form>
  </section>
}

// Keep the contact controls and thread separate so narrow screens can show one at a time.
export default function Inbox() {
  usePageTitle('Inbox')
  const [selected, setSelected] = useState('')
  const [version, setVersion] = useState(0)
  const contactsPanel = useRef(null)
  const threadPanel = useRef(null)
  const refresh = useCallback(() => setVersion(value => value + 1), [])
  const conversations = useHomeData(getConversations, version, { keepPrevious: true })
  const contacts = useHomeData(getContacts)
  function select(id) {
    setSelected(id)
    if (matchMedia('(max-width: 767.98px)').matches) {
      requestAnimationFrame(() => (id ? threadPanel : contactsPanel).current?.focus())
    }
  }
  return <div className="lh-tool-page">
    <PageHeader title="Inbox" />
    <div className={'lh-inbox-grid lh-inbox-surface' + (selected ? ' has-thread' : '')}>
      <aside ref={contactsPanel} tabIndex={-1} aria-label="Conversations">
        <h2>Conversations</h2>
        {contacts.loading && <LoadingState count={1} />}
        {contacts.error && <ErrorState message={contacts.error} onRetry={contacts.retry} />}
        {contacts.data && <FormField label="Start a conversation" as="select" value={selected}
          onChange={event => select(event.target.value)}>
          <option value="">Choose a contact</option>
          {contacts.data.contacts.map(contact => <option key={contact._id} value={contact._id}>{contact.name}</option>)}
        </FormField>}
        {conversations.loading && !conversations.data && <LoadingState count={1} />}
        {conversations.error && <ErrorState message={conversations.error} onRetry={conversations.retry} />}
        {conversations.data?.conversations.length === 0 && <p>No conversations yet.</p>}
        <ul className="lh-inbox-contacts">{conversations.data?.conversations.map(({ contact, latest, unreadCount }) => (
          <li key={contact._id}><button type="button" className="btn btn-text lh-conversation" aria-pressed={selected === contact._id}
            onClick={() => select(contact._id)}>
            <Avatar name={contact.name} />
            <span className="lh-conversation-copy"><strong>{contact.name}</strong><small>{latest.body}</small></span>
            {unreadCount > 0 && <span className="lh-conversation-count">{unreadCount}<span className="visually-hidden"> unread</span></span>}
          </button></li>
        ))}</ul>
      </aside>
      <div ref={threadPanel} tabIndex={-1} className="lh-inbox-pane" aria-label="Conversation">
        {selected ? <>
          <button type="button" className="btn btn-text lh-thread-back" onClick={() => select('')}>
            <ArrowLeft aria-hidden="true" /> Conversations
          </button>
          <Thread key={selected} contactId={selected} refresh={refresh} />
        </> : <div className="lh-inbox-empty"><ChatDots size={24} aria-hidden="true" /><p>Choose a contact to open a thread.</p></div>}
      </div>
    </div>
  </div>
}
