import axios from 'axios'
import { act, render, screen, waitFor } from '@testing-library/react'
import { SWRConfig } from 'swr'
import FailedWorkOrdersAlert from '.'

const client = axios.create()

const failedWorkOrderEvent = (status) => ({
  id: 1,
  workOrderId: '10000001',
  operativeId: '111111',
  failureReason: 'TimesheetNotFound',
  errorMessage: 'No timesheet',
  closedAt: '2026-11-09T12:00:00Z',
  status,
  attemptCount: 1,
  firstFailedAt: '2026-11-09T12:05:00Z',
  lastFailedAt: '2026-11-10T09:30:00Z',
  resolvedAt: null,
  resolvedBy: null,
})

const renderAlert = () =>
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <FailedWorkOrdersAlert />
    </SWRConfig>
  )

describe('FailedWorkOrdersAlert', () => {
  beforeEach(() => {
    client.get.mockReset()
  })

  it('requests the failed work order events', async () => {
    client.get.mockResolvedValueOnce({ status: 200, data: [] })

    renderAlert()

    await waitFor(() =>
      expect(client.get).toHaveBeenCalledWith('/failed-work-order-events')
    )
    expect(client.get).toHaveBeenCalledTimes(1)
  })

  it('shows the alert when there are pending work orders', async () => {
    client.get.mockResolvedValueOnce({
      status: 200,
      data: [failedWorkOrderEvent('Pending')],
    })

    renderAlert()

    expect(
      await screen.findByText(/failed to be processed within Bonus Calc/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Review failed work orders' })
    ).toHaveAttribute('href', '/failed-work-orders')
  })

  it('does not show the alert when there are no pending work orders', async () => {
    client.get.mockResolvedValueOnce({
      status: 200,
      data: [failedWorkOrderEvent('Resolved'), failedWorkOrderEvent('Skipped')],
    })

    const { container } = renderAlert()

    // Let the response be processed, so an alert would have had time to appear
    await waitFor(() => expect(client.get).toHaveBeenCalled())
    await act(async () => {
      await client.get.mock.results[0].value
    })

    expect(
      screen.queryByText('Please review unprocessed work orders')
    ).not.toBeInTheDocument()
    expect(container).toBeEmptyDOMElement()
  })
})
