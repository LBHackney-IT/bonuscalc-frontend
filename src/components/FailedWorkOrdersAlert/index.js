import Link from 'next/link'
import { useFailedWorkOrderEvents } from '@/utils/apiClient'

const FailedWorkOrdersAlert = () => {
  const { failedWorkOrderEvents } = useFailedWorkOrderEvents()

  // Stay quiet while loading or on error, as this is only a heads up
  const hasPending = failedWorkOrderEvents?.some(
    (event) => event.status === 'Pending'
  )

  if (!hasPending) return null

  return (
    <section
      className="lbh-page-announcement lbh-page-announcement--warning"
      id="failed-work-orders-alert"
    >
      <h3 className="lbh-page-announcement__title govuk-!-font-size-19">
        Please review unprocessed work orders
      </h3>
      <div className="lbh-page-announcement__content govuk-!-font-size-16">
        <p>
          Some work orders have failed to be processed within Bonus Calc. Please
          review them before closing any periods.
        </p>
        <p>
          <Link href="/failed-work-orders" className="lbh-link">
            Review failed work orders
          </Link>
        </p>
      </div>
    </section>
  )
}

export default FailedWorkOrdersAlert
