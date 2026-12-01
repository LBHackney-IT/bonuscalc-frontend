import Link from 'next/link'
import PropTypes from 'prop-types'
import { Table, THead, TBody, TR, TH, TD } from '@/components/Table'

const FailedWorkOrders = ({ failedWorkOrderEvents }) => {
  const repairsHubUrl = process.env.NEXT_PUBLIC_REPAIRS_HUB_URL

  return (
    <>
      {failedWorkOrderEvents.length > 0 ? (
        <Table id="failed-work-orders">
          <THead>
            <TR>
              <TH scope="col">Work order</TH>
              <TH scope="col">Operative</TH>
              <TH scope="col">Reason</TH>
              <TH scope="col">Closed</TH>
              <TH scope="col">Last failed</TH>
              <TH scope="col" numeric={true}>
                Attempts
              </TH>
              <TH scope="col">Status</TH>
            </TR>
          </THead>
          <TBody>
            {failedWorkOrderEvents.map((event) => (
              <TR key={event.id}>
                <TD>
                  <Link
                    href={`${repairsHubUrl}/${event.workOrderId}`}
                    target="_blank"
                    className="lbh-link"
                  >
                    {event.workOrderId}
                  </Link>
                </TD>
                <TD>
                  {event.hasOperativePage ? (
                    <Link href={event.operativeUrl} className="lbh-link">
                      {event.operativeId}
                    </Link>
                  ) : (
                    event.operativeId
                  )}
                </TD>
                <TD>{event.failureDescription}</TD>
                <TD>{event.closedDate || <>&ndash;</>}</TD>
                <TD>{event.lastFailedDate}</TD>
                <TD numeric={true}>{event.attemptCount}</TD>
                <TD>{event.status}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      ) : (
        <p className="lbh-body-m">There are no failed work orders.</p>
      )}
    </>
  )
}

FailedWorkOrders.propTypes = {
  failedWorkOrderEvents: PropTypes.array.isRequired,
}

export default FailedWorkOrders
