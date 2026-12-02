import Button from '@/components/Button'
import Spinner from '@/components/Spinner'
import ErrorMessage from '@/components/ErrorMessage'
import FailedWorkOrders from '@/components/FailedWorkOrders'
import StatusFilter from '@/components/FailedWorkOrders/StatusFilter'
import { useState } from 'react'
import { useFailedWorkOrderEvents } from '@/utils/apiClient'
import { DATA_ADMIN_ROLE } from '@/utils/user'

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
      <p className="lbh-body-m govuk-!-margin-top-2 govuk-!-margin-bottom-8">
        Work orders that could not be added to an operative’s timesheet.
      </p>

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

export const getServerSideProps = async (ctx) => {
  const { query } = ctx

  return {
    props: {
      query: query,
      currentPage: 'failed-work-orders',
    },
  }
}

FailedWorkOrdersPage.permittedRoles = [DATA_ADMIN_ROLE]

export default FailedWorkOrdersPage
