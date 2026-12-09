import axios from 'axios'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SWRConfig } from 'swr'
import FailedWorkOrdersPage from '.'

const client = axios.create()

const failedWorkOrderEvent = (overrides = {}) => ({
  id: 1,
  workOrderId: '10000001',
  operativeId: '111111',
  failureReason: 'TimesheetNotFound',
  errorMessage: 'No timesheet',
  closedAt: '2026-11-09T12:00:00Z',
  status: 'Pending',
  attemptCount: 1,
  firstFailedAt: '2026-11-09T12:05:00Z',
  lastFailedAt: '2026-11-10T09:30:00Z',
  resolvedAt: null,
  resolvedBy: null,
  ...overrides,
})

const pending = failedWorkOrderEvent()
const resolved = failedWorkOrderEvent({
  id: 2,
  workOrderId: '10000002',
  operativeId: '222222',
  status: 'Resolved',
})

// Each test gets its own SWR cache and no retries, so requests are predictable
const renderPage = () =>
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <FailedWorkOrdersPage />
    </SWRConfig>
  )

const respondWith = (...events) =>
  client.get.mockResolvedValueOnce({ status: 200, data: events })

const statusSelect = () => screen.getByRole('combobox', { name: 'Status' })

describe('FailedWorkOrdersPage', () => {
  const originalRepairsHubUrl = process.env.NEXT_PUBLIC_REPAIRS_HUB_URL

  beforeEach(() => {
    process.env.NEXT_PUBLIC_REPAIRS_HUB_URL =
      'https://repairs-hub.test/work-orders'
    client.get.mockReset()
  })

  afterEach(() => {
    process.env.NEXT_PUBLIC_REPAIRS_HUB_URL = originalRepairsHubUrl
  })

  it('loads the failed work orders', async () => {
    respondWith(
      pending,
      failedWorkOrderEvent({
        id: 3,
        workOrderId: '10000003',
        operativeId: '333333',
        failureReason: 'OperativeNotFound',
        attemptCount: 3,
      })
    )

    renderPage()

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Operative 111111',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Operative 333333' })
    ).toBeInTheDocument()

    expect(screen.getByRole('link', { name: '10000001' })).toHaveAttribute(
      'href',
      'https://repairs-hub.test/work-orders/10000001'
    )
    expect(screen.getByRole('link', { name: '10000003' })).toBeInTheDocument()

    expect(screen.getByText('No timesheet for the week closed')).toBeVisible()
    expect(
      screen.getByText('Operative not set up in bonus scheme')
    ).toBeVisible()
    expect(screen.getByText('1 attempt to retry')).toBeVisible()
    expect(screen.getByText('3 attempts to retry')).toBeVisible()

    expect(client.get).toHaveBeenCalledTimes(1)
    expect(client.get).toHaveBeenCalledWith('/failed-work-order-events')
  })

  it('shows an error when the failed work orders cannot be loaded', async () => {
    client.get.mockRejectedValueOnce(new Error('Network Error'))

    renderPage()

    expect(
      await screen.findByText('Unable to fetch failed work orders')
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  })

  describe('refreshing', () => {
    it('fetches the failed work orders again', async () => {
      respondWith(pending)
      renderPage()
      await screen.findByRole('heading', { level: 3, name: /10000001/ })

      const newer = failedWorkOrderEvent({
        id: 3,
        workOrderId: '10000003',
        operativeId: '333333',
      })
      respondWith(pending, newer)

      await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))

      expect(
        await screen.findByRole('heading', { level: 3, name: /10000003/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { level: 3, name: /10000001/ })
      ).toBeInTheDocument()
      expect(client.get).toHaveBeenCalledTimes(2)
    })

    it('disables the button until the new results have loaded', async () => {
      respondWith(pending)
      renderPage()
      await screen.findByRole('heading', { level: 3, name: /10000001/ })

      let finishRefresh
      client.get.mockReturnValueOnce(
        new Promise((resolve) => {
          finishRefresh = () => resolve({ status: 200, data: [pending] })
        })
      )

      await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))

      expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled()

      finishRefresh()

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled()
      )
    })
  })

  it('keeps the popup open when the retried work order leaves the list', async () => {
    client.post.mockResolvedValueOnce({ status: 200 })
    respondWith(pending)
    // Retrying refreshes the shared SWR cache, as used by the app
    render(<FailedWorkOrdersPage />)
    await screen.findByRole('heading', { level: 3, name: /10000001/ })

    respondWith({ ...pending, status: 'Resolved' })
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await userEvent.click(screen.getByRole('button', { name: 'Reprocess' }))

    expect(
      await screen.findByText('There are no pending errors.')
    ).toBeInTheDocument()
    expect(client.post).toHaveBeenCalledWith(
      '/failed-work-order-events/1/retry'
    )
    expect(screen.getByRole('dialog')).toHaveTextContent('1 sent successfully')
  })

  describe('filtering by status', () => {
    it('only shows pending errors by default', async () => {
      respondWith(pending, resolved)

      renderPage()

      expect(
        await screen.findByRole('heading', { level: 3, name: /10000001/ })
      ).toBeInTheDocument()
      expect(statusSelect()).toHaveValue('Pending')
      expect(
        screen.queryByRole('heading', { level: 3, name: /10000002/ })
      ).not.toBeInTheDocument()
    })

    it('shows every error when changed to any status', async () => {
      respondWith(pending, resolved)
      renderPage()
      await screen.findByRole('heading', { level: 3, name: /10000001/ })

      await userEvent.selectOptions(statusSelect(), 'Any status')

      expect(
        screen.getByRole('heading', { level: 3, name: /10000001/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { level: 3, name: /10000002/ })
      ).toBeInTheDocument()
    })

    it('only shows resolved errors when changed to resolved', async () => {
      respondWith(pending, resolved)
      renderPage()
      await screen.findByRole('heading', { level: 3, name: /10000001/ })

      await userEvent.selectOptions(statusSelect(), 'Resolved')

      expect(
        screen.getByRole('heading', { level: 3, name: /10000002/ })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { level: 3, name: /10000001/ })
      ).not.toBeInTheDocument()
    })

    it('keeps the selected status after refreshing', async () => {
      respondWith(pending, resolved)
      renderPage()
      await screen.findByRole('heading', { level: 3, name: /10000001/ })
      await userEvent.selectOptions(statusSelect(), 'Resolved')

      respondWith(pending, resolved)
      await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))

      expect(
        await screen.findByRole('heading', { level: 3, name: /10000002/ })
      ).toBeInTheDocument()
      expect(statusSelect()).toHaveValue('Resolved')
      expect(
        screen.queryByRole('heading', { level: 3, name: /10000001/ })
      ).not.toBeInTheDocument()
    })
  })
})
