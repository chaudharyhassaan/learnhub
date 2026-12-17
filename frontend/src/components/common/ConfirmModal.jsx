import { useId } from 'react'
import Modal from 'react-bootstrap/Modal'
import { ExclamationTriangle } from 'react-bootstrap-icons'
import HoldConfirmButton from './HoldConfirmButton'
import ProgressButton from './ProgressButton'

// Lock dismissal while the caller's operation is pending to avoid duplicate changes.
export default function ConfirmModal({ show, title, message, onCancel, onConfirm, loading = false,
  confirmLabel, loadingLabel, error, dangerous = false }) {
  const id = useId()
  return <Modal show={show} onHide={loading ? undefined : onCancel} centered
    backdrop={loading ? 'static' : true} keyboard={!loading} aria-labelledby={id} aria-describedby={id + '-message'}>
    <Modal.Header><Modal.Title as="h2" className="text-break lh-confirm-title" id={id}>
      <ExclamationTriangle size={20} aria-hidden="true" />{title}
    </Modal.Title></Modal.Header>
    <Modal.Body id={id + '-message'}>
      {message}
      {error && <p className="lh-error lh-confirm-error">{error}</p>}
    </Modal.Body>
    <Modal.Footer>
      <button type="button" autoFocus disabled={loading} className="btn btn-outline-primary" onClick={onCancel}>Cancel</button>
      {confirmLabel ? <ProgressButton className={dangerous ? 'btn-danger' : 'btn-primary'}
        disabled={!show} loading={loading} loadingLabel={loadingLabel} onClick={onConfirm}>
        {confirmLabel}
      </ProgressButton> : <HoldConfirmButton key={String(show)} disabled={!show} loading={loading} onConfirm={onConfirm} />}
    </Modal.Footer>
  </Modal>
}
