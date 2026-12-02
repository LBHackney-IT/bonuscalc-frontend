import cx from 'classnames'
import Link from 'next/link'
import PropTypes from 'prop-types'
import { ANY_STATUS } from './StatusFilter'

const STATUS_TAG_CLASSES = {
  Resolved: 'govuk-tag--green',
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

const FailedWorkOrder = ({ event }) => {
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
    </li>
  )
}

const Operative = ({ operativeId, events }) => {
  // The most recent failure reflects whether the operative exists in bonus calc now
  const latest = events[0]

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
      </header>

      <ol className="bc-failed-work-orders__work-orders">
        {events.map((event) => (
          <FailedWorkOrder key={event.id} event={event} />
        ))}
      </ol>
    </li>
  )
}

const FailedWorkOrders = ({ failedWorkOrderEvents, status = ANY_STATUS }) => {
  if (failedWorkOrderEvents.length === 0) {
    return <p className="lbh-body-m">There are no failed work orders.</p>
  }

  const visibleEvents =
    status === ANY_STATUS
      ? failedWorkOrderEvents
      : failedWorkOrderEvents.filter((event) => event.status === status)

  return (
    <>
      {visibleEvents.length > 0 ? (
        <ol className="bc-failed-work-orders__list" id="failed-work-orders">
          {groupByOperative(visibleEvents).map(({ operativeId, events }) => (
            <Operative
              key={operativeId}
              operativeId={operativeId}
              events={events}
            />
          ))}
        </ol>
      ) : (
        <p className="lbh-body-m">
          There are no {status.toLowerCase()} errors.
        </p>
      )}
    </>
  )
}

FailedWorkOrders.propTypes = {
  failedWorkOrderEvents: PropTypes.array.isRequired,
  status: PropTypes.string,
}

export default FailedWorkOrders
