import getInitials from '../../utils/getInitials'

export default function Avatar({ name }) {
  return <span className="lh-avatar" aria-hidden="true">{getInitials(name)}</span>
}
