import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'react-bootstrap-icons'
import { Link } from 'react-router-dom'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { getEvents } from '../../services/dashboardService'
import { DAY_MS, calendarParts, formatCalendarDay, formatMonth, formatTime, pakistanDate, startOfWeek } from '../../utils/locale'
import useHomeData from '../public/useHomeData'
import './calendar.css'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hours = Array.from({ length: 11 }, (_, index) => index + 8)

function overlaps(event, day) {
  const { year, month, day: date } = calendarParts(day)
  return new Date(event.startsAt) < pakistanDate(year, month, date + 1) &&
    new Date(event.endsAt) > pakistanDate(year, month, date)
}

function eventTime(event) {
  return formatTime(event.startsAt, false) + ' to ' + formatTime(event.endsAt)
}

// Position events within the visible hours and keep simultaneous events in separate lanes.
function Timeline({ events, day, now }) {
  const { year, month, day: date } = calendarParts(day)
  const start = pakistanDate(year, month, date, 8).getTime()
  const end = pakistanDate(year, month, date, 18).getTime()
  const lanes = []
  const blocks = events.filter(event => new Date(event.startsAt) < end && new Date(event.endsAt) > start).map(event => {
    const begins = Math.max(start, new Date(event.startsAt).getTime())
    const finishes = Math.min(end, new Date(event.endsAt).getTime())
    let lane = lanes.findIndex(until => until <= begins)
    if (lane < 0) lane = lanes.length
    lanes[lane] = finishes
    return { event, lane, begins, finishes }
  })
  const percent = time => 100 * (time - start) / (end - start)
  return <>
    <div className="lh-timeline" aria-label="Schedule from 8 am to 6 pm PKT">
      {hours.map((hour, index) => <div className="lh-hour" key={hour} style={{ top: index * 10 + '%' }}>
        <span>{hour > 12 ? hour - 12 : hour}{hour >= 12 ? 'pm' : 'am'}</span>
      </div>)}
      <div className="lh-timeline-events">
        {blocks.map(({ event, lane, begins, finishes }) => <div className="lh-timeline-event" key={event._id}
          style={{ top: percent(begins) + '%', height: (percent(finishes) - percent(begins)) + '%',
            left: 100 * lane / lanes.length + '%', width: 100 / lanes.length + '%' }}
          title={event.title + ', ' + eventTime(event)}>
          <strong>{event.title}</strong><small>{eventTime(event)}</small>
        </div>)}
        {now >= start && now <= end && <div className="lh-time-marker" style={{ top: percent(now) + '%' }} aria-label="Current time" />}
      </div>
    </div>
    {events.length > blocks.length && <p>More events are listed on the Schedule page.</p>}
  </>
}

// Fetch the month once. Date selection uses that result for the timeline or editable list.
export default function Calendar({ compact = false, onEdit, onAdd, calendarVersion }) {
  const [selected, setSelected] = useState(() => new Date())
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])
  const { year, month, day: selectedDay } = calendarParts(selected)
  const todayParts = calendarParts(today)
  const first = pakistanDate(year, month, 1)
  const total = calendarParts(pakistanDate(year, month + 1, 0)).day
  const daysBeforeFirst = (first - startOfWeek(first)) / DAY_MS
  const from = String(first.toISOString())
  const to = String(pakistanDate(year, month + 1, 1).toISOString())
  const load = useCallback(() => getEvents(from, to), [from, to])
  const result = useHomeData(load, calendarVersion)
  const all = result.data?.events || []
  const events = all.filter(event => overlaps(event, selected))
  // An empty date only needs the timeline when the current-time marker is visible.
  const showTimeline = events.length > 0 ||
    (today >= pakistanDate(year, month, selectedDay, 8) && today <= pakistanDate(year, month, selectedDay, 18))

  return <section className={compact ? 'card lh-events-panel' : 'lh-events-panel'}>
    {compact && <div className="lh-section-heading"><h2>Events</h2><Link className="btn btn-text" to="/dashboard/schedule">View All</Link></div>}
    <div className="lh-month-heading">
      <button type="button" className="btn btn-text" aria-label="Previous month" onClick={() => setSelected(pakistanDate(year, month - 1, 1))}><ChevronLeft aria-hidden="true" /></button>
      <strong aria-live="polite">{formatMonth(first)}</strong>
      <button type="button" className="btn btn-text" aria-label="Next month" onClick={() => setSelected(pakistanDate(year, month + 1, 1))}><ChevronRight aria-hidden="true" /></button>
    </div>
    <div className="lh-calendar-grid">
      {weekdays.map(day => <span key={day}>{day}</span>)}
      {Array.from({ length: daysBeforeFirst }, (_, index) => <span key={'pad-' + index} />)}
      {Array.from({ length: total }, (_, index) => {
        const day = pakistanDate(year, month, index + 1)
        const hasEvent = all.some(event => overlaps(event, day))
        const isToday = year === todayParts.year && month === todayParts.month && index + 1 === todayParts.day
        return <button type="button" key={index} aria-pressed={selectedDay === index + 1}
          aria-current={isToday ? 'date' : undefined}
          className={hasEvent ? 'lh-calendar-event' : undefined}
          aria-label={formatCalendarDay(day) + (hasEvent ? ', has events' : '')} onClick={() => setSelected(day)}>{index + 1}</button>
      })}
    </div>
    <div className="lh-events-day" key={formatCalendarDay(selected)}>
      <div className="lh-section-heading"><h3>{formatCalendarDay(selected)}</h3>
        {onAdd && <button type="button" className="btn btn-primary" onClick={() => onAdd(selected)}>Add event</button>}
      </div>
      {result.loading && <LoadingState count={2} />}
      {result.error && <ErrorState message={result.error} onRetry={result.retry} />}
      {result.data && events.length === 0 && <p>No events on this date.</p>}
      {compact && result.data && showTimeline && <Timeline events={events} day={selected} now={today} />}
      {!compact && <ul className="lh-dashboard-list">{events.map(event => <li key={event._id}>
        <div><strong>{event.title}</strong><p>{eventTime(event)} · {event.type}</p>{event.description && <p>{event.description}</p>}</div>
        {onEdit && <button type="button" className="btn btn-outline-primary" onClick={() => onEdit(event)}>Edit</button>}
      </li>)}</ul>}
    </div>
  </section>
}
