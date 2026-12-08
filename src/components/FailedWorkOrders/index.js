import cx from 'classnames'
import Link from 'next/link'
import PropTypes from 'prop-types'
import { useState } from 'react'
import Button from '@/components/Button'
import LinkButton from '@/components/LinkButton'
import Spinner from '@/components/Spinner'
import ErrorMessage from '@/components/ErrorMessage'
import { retryFailedWorkOrderEvent } from '@/utils/apiClient'
import { ANY_STATUS } from './StatusFilter'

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

const RetryButton = ({ event }) => {
  const [isRetrying, setIsRetrying] = useState(false)
  const [error, setError] = useState(null)

  const onRetry = async () => {
    setIsRetrying(true)
    setError(null)

    const result = await retryFailedWorkOrderEvent(event.id)

    // On success the list is refreshed and this event is no longer pending
    if (!result.ok) setError(result.error)
    setIsRetrying(false)
  }

  return (
    <div className="bc-failed-work-orders__retry">
      <Button
        className="govuk-!-margin-0 lbh-button--secondary"
        onClick={onRetry}
        disabled={isRetrying}
      >
        Retry
      </Button>
      {isRetrying && <Spinner />}
      {error && <ErrorMessage description={error} />}
    </div>
  )
}

RetryButton.propTypes = {
  event: PropTypes.object.isRequired,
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

      {event.isPending && <RetryButton event={event} />}
    </li>
  )
}

const Operative = ({ operativeId, events }) => {
  // The most recent failure reflects whether the operative exists in bonus calc now
  const latest = events[0]
  const [showAll, setShowAll] = useState(false)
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

      <ol className="bc-failed-work-orders__work-orders">
        {visibleEvents.map((event) => (
          <FailedWorkOrder key={event.id} event={event} />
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
