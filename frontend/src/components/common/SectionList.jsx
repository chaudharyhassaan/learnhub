import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Plus } from 'react-bootstrap-icons'
import { formatDate } from '../../utils/format'

// Keyboard buttons reorder the same IDs as the native drag interaction.
export default function SectionList({ sections, active, onSelect, onAdd, onReorder, busy, updated }) {
  const [dragged, setDragged] = useState('')
  function move(source, target) {
    if (busy || source < 0 || source === target || target < 0 || target >= sections.length) return
    const ids = sections.map(section => section._id)
    const [id] = ids.splice(source, 1)
    ids.splice(target, 0, id)
    onReorder(ids)
  }
  return <aside className="card lh-v2-content">
    <button type="button" className="btn btn-text lh-v2-section-link" aria-pressed={!active} onClick={() => onSelect('')}>
      General Information
    </button>
    {updated && <small>Updated {updated}</small>}
    <div className="lh-section-heading">
      <h2>Sections {sections.length}</h2>
      <button type="button" className="btn btn-outline-primary" aria-label="Add section" disabled={busy || !onAdd} onClick={onAdd}>
        <Plus size={20} aria-hidden="true" />
      </button>
    </div>
    <ol className="lh-v2-section-list">{sections.map((section, index) => <li key={section._id}
      draggable={!busy} onDragStart={event => {
        setDragged(section._id)
        event.dataTransfer.setData('text/plain', section._id)
        event.dataTransfer.effectAllowed = 'move'
      }} onDragEnd={() => setDragged('')}
      onDragOver={event => { if (dragged) event.preventDefault() }}
      onDrop={event => { event.preventDefault(); move(sections.findIndex(item => item._id === dragged), index); setDragged('') }}>
      <button className="btn btn-text lh-v2-section-link" type="button" aria-pressed={active === section._id} onClick={() => onSelect(section._id)}>
        <GripVertical aria-hidden="true" /><span>Section {String(index + 1).padStart(2, '0')}<small>{section.title}</small>
          {section.updatedAt && <small>Updated on {formatDate(section.updatedAt)}</small>}</span>
      </button>
      <div className="lh-v2-actions">
        <button type="button" className="btn btn-text" aria-label={'Move section ' + (index + 1) + ' up'}
          disabled={busy || index === 0} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden="true" /></button>
        <button type="button" className="btn btn-text" aria-label={'Move section ' + (index + 1) + ' down'}
          disabled={busy || index === sections.length - 1} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden="true" /></button>
      </div>
    </li>)}</ol>
  </aside>
}
