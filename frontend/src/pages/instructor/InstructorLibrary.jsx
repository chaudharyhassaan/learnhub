import { useState } from 'react'
import { Folder2 } from 'react-bootstrap-icons'
import ConfirmModal from '../../components/common/ConfirmModal'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import PageHeader from '../../components/common/PageHeader'
import PrivateFileLink from '../../components/common/PrivateFileLink'
import ProgressBar from '../../components/common/ProgressBar'
import { getLibraryFiles } from '../../services/courseV2Service'
import { createLibraryFolder, deleteLibraryFile, deleteLibraryFolder, getLibraryAccess, getLibraryFolders,
  updateLibraryFile, updateLibraryFolder, uploadLibraryFile } from '../../services/instructorV2Service'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from '../public/useHomeData'
import useDashboardAction from '../dashboard/useDashboardAction'

function FolderNodes({ folders, parent, active, select, visited = [] }) {
  const children = folders.filter(folder => (folder.parent || '') === parent && !visited.includes(folder._id))
  if (!children.length) return null
  return <ul>{children.map(folder => <li key={folder._id}>
    <button className="btn btn-text lh-v2-folder-link" type="button" aria-pressed={active === folder._id} onClick={() => select(folder._id)}>
      <Folder2 aria-hidden="true" />{folder.name}
    </button>
    <FolderNodes folders={folders} parent={folder._id} active={active} select={select} visited={[...visited, folder._id]} />
  </li>)}</ul>
}

function validParents(folders, item) {
  if (!item) return folders
  const byId = new Map(folders.map(folder => [folder._id, folder]))
  return folders.filter(folder => {
    if (item.instructor !== folder.instructor) return false
    const seen = new Set(['' + item._id])
    let current = folder
    while (current) {
      if (seen.has(current._id)) return false
      seen.add(current._id)
      current = byId.get(current.parent)
    }
    return true
  })
}

function FolderForm({ editing, folders, selected, close, saved }) {
  const action = useDashboardAction()
  return <form className="lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const { name, parentId } = Object.fromEntries(new FormData(event.currentTarget))
    const fields = { name, parentId: parentId || null }
    action.run(() => editing ? updateLibraryFolder(editing._id, fields) : createLibraryFolder(fields), 'Folder saved.', saved)
  }}>
    <h2>{editing ? 'Edit folder' : 'New folder'}</h2>
    <FormField label="Folder name" name="name" maxLength={60} required defaultValue={editing?.name} error={action.fields.name} />
    <FormField label="Parent folder" name="parentId" as="select" defaultValue={editing ? editing.parent || '' : selected} error={action.fields.parentId}>
      <option value="">All files (top level)</option>{validParents(folders, editing).map(folder =>
        <option key={folder._id} value={folder._id}>{folder.name}</option>)}
    </FormField>
    {action.error?.message && <p className="lh-error" role="alert">{action.error.message}</p>}
    <div className="lh-v2-actions"><button className="btn btn-text" type="button" onClick={close}>Cancel</button>
      <button className="btn btn-primary" type="submit" disabled={action.busy}>Save folder</button></div>
  </form>
}

function Upload({ selected, saved }) {
  const action = useDashboardAction()
  const [progress, setProgress] = useState(0)
  const [invalid, setInvalid] = useState('')
  return <form className="lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    if (fields.get('file')?.size > 50 * 1024 * 1024) { setInvalid('Choose a file no larger than 50 MB.'); return }
    setInvalid('')
    if (selected) fields.set('folderId', selected)
    setProgress(0)
    action.run(() => uploadLibraryFile(fields, event => {
      if (event.total) setProgress(100 * event.loaded / event.total)
    }), 'File uploaded.', () => { form.reset(); saved() })
  }}>
    <FormField label="File" name="file" type="file" accept=".pdf,.mp4,.png,.jpg,.jpeg" required
      disabled={action.busy} hint="PDF, MP4, PNG, or JPEG up to 50 MB." error={invalid || action.fields.file} />
    {action.error?.message && <p className="lh-error" role="alert">{action.error.message}</p>}
    {action.busy && <ProgressBar value={progress} label="Uploading library file" />}
    <button className="btn btn-primary lh-fit-button" type="submit" disabled={action.busy}>{action.busy ? 'Uploading...' : 'Upload file'}</button>
  </form>
}

function FileForm({ file, folders, close, saved }) {
  const action = useDashboardAction()
  return <form className="lh-v2-section" onSubmit={event => {
    event.preventDefault()
    const { originalName, folderId } = Object.fromEntries(new FormData(event.currentTarget))
    action.run(() => updateLibraryFile(file._id, { originalName, folderId: folderId || null }), 'File updated.', saved)
  }}>
    <FormField label="File name" name="originalName" defaultValue={file.originalName} maxLength={255} required error={action.fields.originalName} />
    <FormField label="Move to folder" name="folderId" as="select" defaultValue={file.folder || ''} error={action.fields.folderId}>
      <option value="">All files (top level)</option>
      {folders.filter(folder => folder.instructor === file.instructor).map(folder =>
        <option key={folder._id} value={folder._id}>{folder.name}</option>)}
    </FormField>
    {action.error?.message && <p className="lh-error" role="alert">{action.error.message}</p>}
    <div className="lh-v2-actions"><button type="button" className="btn btn-text" onClick={close}>Cancel</button>
      <button type="submit" className="btn btn-primary" disabled={action.busy}>Save file</button></div>
  </form>
}

// Load owned metadata once per refresh. Search spans the folder tree without fetching the files.
export default function InstructorLibrary() {
  usePageTitle('Files and Folders')
  const tree = useHomeData(getLibraryFolders)
  const result = useHomeData(getLibraryFiles)
  const [folderId, setFolderId] = useState('')
  const [search, setSearch] = useState('')
  const [folderEditor, setFolderEditor] = useState(null)
  const [editedFile, setEditedFile] = useState('')
  const [pending, setPending] = useState(null)
  const action = useDashboardAction()
  const folders = tree.data?.folders || []
  const selected = folders.find(folder => folder._id === folderId)
  const query = search.trim().toLowerCase()
  const files = result.data?.files.filter(file => query ? file.originalName.toLowerCase().includes(query) : (file.folder || '') === folderId)
  const matchingFolders = query ? folders.filter(folder => folder.name.toLowerCase().includes(query)) : []
  function select(id) { setFolderId(id); setSearch(''); setFolderEditor(null); setEditedFile('') }

  function remove() {
    action.run(() => pending.kind === 'folder' ? deleteLibraryFolder(pending.id) : deleteLibraryFile(pending.id),
      'Deleted.', () => {
        if (pending.kind === 'folder') { select(''); tree.retry() }
        else result.retry()
        setPending(null)
      })
  }

  return <div className="lh-tool-page">
    <PageHeader title="Files and Folders" description="Keep your course materials organized." />
    <div className="lh-v2-editor">
      <aside className="card lh-v2-content">
        <h2>Folders</h2>
        {tree.loading && <LoadingState count={1} />}
        {tree.error && <ErrorState message={tree.error} onRetry={tree.retry} />}
        <div className="lh-v2-folder-tree">
          <button className="btn btn-text lh-v2-folder-link" type="button" aria-pressed={!folderId} onClick={() => select('')}>Top level</button>
          <FolderNodes folders={folders} parent="" active={folderId} select={select} />
        </div>
        <button className="btn btn-outline-primary" type="button" onClick={() => setFolderEditor({})}>New folder</button>
      </aside>
      <section className="lh-v2-section">
        <div className="lh-section-heading"><h2>{selected?.name || 'Files'}</h2>
          {selected && <div className="lh-v2-actions">
            <button className="btn btn-text" type="button" onClick={() => setFolderEditor(selected)}>Edit folder</button>
            <button className="btn btn-text" type="button" onClick={() => setPending({ kind: 'folder', id: selected._id })}>Delete folder</button>
          </div>}
        </div>
        <FormField label="Search files and folders" type="search" value={search} onChange={event => setSearch(event.target.value)} />
        {matchingFolders.length > 0 && <ul className="lh-dashboard-list">{matchingFolders.map(folder => <li key={folder._id}>
          <button className="btn btn-text" type="button" onClick={() => select(folder._id)}><Folder2 aria-hidden="true" />{folder.name}</button>
        </li>)}</ul>}
        {folderEditor && <FolderForm key={folderEditor._id || 'new'} editing={folderEditor._id ? folderEditor : undefined}
          folders={folders} selected={folderId} close={() => setFolderEditor(null)}
          saved={data => { select(data.folder._id); tree.retry() }} />}
        {result.loading && <LoadingState count={2} />}
        {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
        {files?.length === 0 && <p>{query ? 'No matching files.' : 'This folder is empty. Upload a file to get started.'}</p>}
        <ul className="lh-dashboard-list">{files?.map(file => <li className="lh-v2-library-row" key={file._id}>
          <div><strong>{file.originalName}</strong><p>{file.mimeType} · {Math.ceil(file.size / 1024)} KB</p></div>
          <div className="lh-v2-actions">
            <PrivateFileLink id={file._id} load={getLibraryAccess} />
            <button className="btn btn-text" type="button" onClick={() => setEditedFile(file._id)}>Edit file</button>
            <button className="btn btn-text" type="button" onClick={() => setPending({ kind: 'file', id: file._id })}>Delete</button>
          </div>
          {editedFile === file._id && <FileForm file={file} folders={folders} close={() => setEditedFile('')}
            saved={() => { setEditedFile(''); result.retry() }} />}
        </li>)}</ul>
        <details><summary>Upload a file</summary><Upload key={folderId} selected={folderId} saved={result.retry} /></details>
      </section>
    </div>
    <ConfirmModal show={Boolean(pending)} title={pending?.kind === 'folder' ? 'Delete folder?' : 'Delete file?'}
      message={pending?.kind === 'folder' ? 'The folder must be empty.' : 'Existing lessons can keep using this file.'}
      loading={action.busy} onCancel={() => setPending(null)} onConfirm={remove} />
  </div>
}
