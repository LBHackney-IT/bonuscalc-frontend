import Button from '@/components/Button'
import Spinner from '@/components/Spinner'
import ErrorMessage from '@/components/ErrorMessage'
import FailedWorkOrders from '@/components/FailedWorkOrders'
import StatusFilter from '@/components/FailedWorkOrders/StatusFilter'
import StatusKey from '@/components/FailedWorkOrders/StatusKey'
import { useState } from 'react'
import { useFailedWorkOrderEvents } from '@/utils/apiClient'

const FailedWorkOrdersPage = () => {
  const { failedWorkOrderEvents, isLoading, isError, refresh } =
    useFailedWorkOrderEvents()
  const [status, setStatus] = useState('Pending')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const onRefresh = async () => {
    setIsRefreshing(true)
    await refresh()
    setIsRefreshing(false)
  }

  return (
    <section className="bc-failed-work-orders govuk-!-margin-bottom-9">
      <h1 className="lbh-heading-h1">Failed work orders</h1>
      <p className="lbh-body-m govuk-!-margin-top-2">
        These work orders were sent to Bonus Calc, but failed to be added to any
        timesheet.
      </p>
      <p className="lbh-body-m">
        Review the errors and resolve the underlying issues before closing a
        bonus period, in case an operative is missing any jobs. Once an issue is
        resolved, use the Retry button to reprocess the work order.
      </p>

      <StatusKey />

      <div className="bc-failed-work-orders__toolbar">
        <StatusFilter
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />

        <Button
          className="govuk-!-margin-0"
          onClick={onRefresh}
          disabled={isLoading || isRefreshing}
        >
          Refresh
        </Button>
      </div>

      {(isLoading || isRefreshing) && <Spinner />}

      {isError && (
        <ErrorMessage description="Unable to fetch failed work orders" />
      )}

      {failedWorkOrderEvents && !isRefreshing && (
        <FailedWorkOrders
          failedWorkOrderEvents={failedWorkOrderEvents}
          status={status}
        />
      )}
    </section>
  )
}

export default FailedWorkOrdersPage
