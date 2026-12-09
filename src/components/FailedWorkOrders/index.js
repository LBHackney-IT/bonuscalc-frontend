import cx from 'classnames'
import Link from 'next/link'
import PropTypes from 'prop-types'
import { useState } from 'react'
import LinkButton from '@/components/LinkButton'
import { ANY_STATUS } from './StatusFilter'
import ReprocessDialog from './ReprocessDialog'

const MAX_COLLAPSED_WORK_ORDERS = 2

const STATUS_TAG_CLASSES = {
  Resolved: 'govuk-tag--green',
  Skipped: 'govuk-tag--grey',
}

// Groups the events by operative. Operatives are ordered by their most recent
// failure, and each operative's work orders are ordered most recent first.
const groupByOperative = (events) => {
  const sorted = [...events].sort((a, b) => b.lastFailedAt.diff(a.lastFailedAt))
  const groups = new Map()

  sorted.forEach((event) => {
    if (!groups.has(event.operativeId)) {
      groups.set(event.operativeId, [])
    }

    groups.get(event.operativeId).push(event)
  })

  return [...groups.entries()].map(([operativeId, events]) => ({
    operativeId,
    events,
  }))
}

const FailedWorkOrder = ({ event, onRetry }) => {
  const repairsHubUrl = process.env.NEXT_PUBLIC_REPAIRS_HUB_URL

  return (
    <li className="bc-failed-work-orders__work-order">
      <header className="bc-failed-work-orders__work-order-header">
        <h3>
          Work order{' '}
          <Link
            href={`${repairsHubUrl}/${event.workOrderId}`}
            target="_blank"
            className="lbh-link"
          >
            {event.workOrderId}
          </Link>
        </h3>
        <strong
          className={cx('govuk-tag lbh-tag', STATUS_TAG_CLASSES[event.status])}
        >
          {event.status}
        </strong>
      </header>

      <p className="bc-failed-work-orders__reason">
        {event.failureDescription}
      </p>

      <ul className="bc-failed-work-orders__details">
        <li>
          {event.closedDate ? `Closed ${event.closedDate}` : 'No closed date'}
        </li>
        <li>Last failed {event.lastFailedDate}</li>
        <li>{event.attemptsDescription}</li>
      </ul>

      {event.canRetry && (
        <LinkButton onClick={() => onRetry([event])}>Retry</LinkButton>
      )}
    </li>
  )
}

FailedWorkOrder.propTypes = {
  event: PropTypes.object.isRequired,
  onRetry: PropTypes.func.isRequired,
}

const Operative = ({ operativeId, events, onRetry }) => {
  // The most recent failure reflects whether the operative exists in bonus calc now
  const latest = events[0]
  const [showAll, setShowAll] = useState(false)
  const retryableEvents = events.filter((event) => event.canRetry)
  const visibleEvents = showAll
    ? events
    : events.slice(0, MAX_COLLAPSED_WORK_ORDERS)

  return (
    <li className="bc-failed-work-orders__operative">
      <header className="bc-failed-work-orders__operative-header">
        <h2>
          Operative{' '}
          {latest.hasOperativePage ? (
            <Link href={latest.operativeUrl} className="lbh-link">
              {operativeId}
            </Link>
          ) : (
            operativeId
          )}
        </h2>
        <p className="lbh-body-s govuk-!-margin-0">
          Showing {visibleEvents.length} of {events.length}{' '}
          {events.length === 1 ? 'work order' : 'work orders'}
        </p>
      </header>

      {retryableEvents.length > 1 && (
        <LinkButton onClick={() => onRetry(retryableEvents)}>
          Retry all
        </LinkButton>
      )}

      <ol className="bc-failed-work-orders__work-orders">
        {visibleEvents.map((event) => (
          <FailedWorkOrder key={event.id} event={event} onRetry={onRetry} />
        ))}
      </ol>

      {events.length > MAX_COLLAPSED_WORK_ORDERS && (
        <LinkButton
          onClick={() => setShowAll(!showAll)}
          aria-expanded={showAll}
        >
          {showAll ? 'Show fewer' : 'Show all'}
        </LinkButton>
      )}
    </li>
  )
}

const FailedWorkOrders = ({ failedWorkOrderEvents, status = ANY_STATUS }) => {
  // Held here so the popup stays open as processed events leave the list
  const [eventsToRetry, setEventsToRetry] = useState(null)

  const visibleEvents =
    status === ANY_STATUS
      ? failedWorkOrderEvents
      : failedWorkOrderEvents.filter((event) => event.status === status)

  return (
    <>
      {failedWorkOrderEvents.length === 0 ? (
        <p className="lbh-body-m">There are no failed work orders.</p>
      ) : visibleEvents.length > 0 ? (
        <ol className="bc-failed-work-orders__list" id="failed-work-orders">
          {groupByOperative(visibleEvents).map(({ operativeId, events }) => (
            <Operative
              key={operativeId}
              operativeId={operativeId}
              events={events}
              onRetry={setEventsToRetry}
            />
          ))}
        </ol>
      ) : (
        <p className="lbh-body-m">
          There are no {status.toLowerCase()} errors.
        </p>
      )}

      {eventsToRetry && (
        <ReprocessDialog
          events={eventsToRetry}
          onClose={() => setEventsToRetry(null)}
        />
      )}
    </>
  )
}

FailedWorkOrders.propTypes = {
  failedWorkOrderEvents: PropTypes.array.isRequired,
  status: PropTypes.string,
}

export default FailedWorkOrders
