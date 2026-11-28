import Dropdown from 'react-bootstrap/Dropdown'
import { ThreeDotsVertical } from 'react-bootstrap-icons'
import { Link } from 'react-router-dom'

export default function KebabMenu({ label, editTo, onDelete }) {
  return <Dropdown align="end">
    <Dropdown.Toggle variant="outline-primary" className="lh-v2-kebab" aria-label={label}>
      <ThreeDotsVertical aria-hidden="true" />
    </Dropdown.Toggle>
    <Dropdown.Menu>
      <Dropdown.Item as={Link} to={editTo}>Edit</Dropdown.Item>
      <Dropdown.Item as="button" onClick={onDelete}>Delete</Dropdown.Item>
    </Dropdown.Menu>
  </Dropdown>
}
