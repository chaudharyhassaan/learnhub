import { useState } from 'react'
import { getFileUrl } from '../../services/lessonService'
import useDashboardAction from '../../pages/dashboard/useDashboardAction'

// A second click opens the signed URL without relying on popup permissions.
export default function PrivateFileLink({ id, load, label = 'Get file link' }) {
  const [url, setUrl] = useState('')
  const action = useDashboardAction()
  return <div className="lh-v2-actions">
    <button className="btn btn-outline-primary" type="button" disabled={action.busy} aria-busy={action.busy}
      onClick={() => action.run(() => load(id), '', result => setUrl(result.fileUrl ? getFileUrl(result.fileUrl) : ''))}>
      {action.busy ? 'Getting link...' : url ? 'Refresh file link' : label}
    </button>
    {url && <a className="btn btn-text" href={url} target="_blank" rel="noopener noreferrer">Open file</a>}
  </div>
}
