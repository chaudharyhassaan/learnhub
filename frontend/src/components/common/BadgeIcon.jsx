import { Award, Book, CheckCircle, Clock, Mortarboard, Star, Trophy } from 'react-bootstrap-icons'

const icons = { first_steps: Book, on_a_roll: CheckCircle, finisher: Trophy, scholar: Mortarboard,
  reviewer: Star, quiz_ace: Award, dedicated: Clock }

export default function BadgeIcon({ badge }) {
  const Icon = icons[badge.key] || Award
  return <li className="lh-v2-badge">
    <span className="lh-v2-badge-icon" data-earned={badge.earned}><Icon size={24} aria-hidden="true" /></span>
    <strong>{badge.title}</strong>
    <small>{badge.earned ? 'Earned' : 'Not earned'} · {badge.description}</small>
  </li>
}
