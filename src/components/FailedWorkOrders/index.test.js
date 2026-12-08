import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FailedWorkOrders from '.'
import { retryFailedWorkOrderEvent } from '@/utils/apiClient'
import { FailedWorkOrderEvent } from '@/models'

jest.mock('@/utils/apiClient', () => ({
  retryFailedWorkOrderEvent: jest.fn(),
}))

const failedWorkOrderEvent = (overrides = {}) =>
  new FailedWorkOrderEvent({
    id: 1,
    workOrderId: '10003773',
    operativeId: '123456',
    failureReason: 'TimesheetNotFound',
    errorMessage:
      'Operative 123456 has no timesheet for the week the work order was closed in',
    closedAt: '2026-11-09T12:00:00Z',
    status: 'Pending',
    attemptCount: 2,
    firstFailedAt: '2026-11-09T12:05:00Z',
    lastFailedAt: '2026-11-10T09:30:00Z',
    resolvedAt: null,
    resolvedBy: null,
    ...overrides,
  })

const operativeHeadings = () =>
  screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

const workOrderHeadings = (container = document.body) =>
  within(container)
    .getAllByRole('heading', { level: 3 })
    .map((h) => h.textContent)

const operativeCard = (operativeId) =>
  screen
    .getByRole('heading', { level: 2, name: `Operative ${operativeId}` })
    .closest('li')

describe('FailedWorkOrders', () => {
  const originalRepairsHubUrl = process.env.NEXT_PUBLIC_REPAIRS_HUB_URL

  beforeEach(() => {
    process.env.NEXT_PUBLIC_REPAIRS_HUB_URL =
      'https://repairs-hub.test/work-orders'
  })

  afterEach(() => {
    process.env.NEXT_PUBLIC_REPAIRS_HUB_URL = originalRepairsHubUrl
  })

  describe('when there are no failed work orders', () => {
    it('shows a message instead of the list', () => {
      render(<FailedWorkOrders failedWorkOrderEvents={[]} />)

      expect(
        screen.getByText('There are no failed work orders.')
      ).toBeInTheDocument()
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
    })
  })

  describe('grouping', () => {
    it('groups related errors by operative', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({
              id: 1,
              operativeId: '111111',
              workOrderId: '10000001',
            }),
            failedWorkOrderEvent({
              id: 2,
              operativeId: '222222',
              workOrderId: '10000002',
            }),
            failedWorkOrderEvent({
              id: 3,
              operativeId: '111111',
              workOrderId: '10000003',
            }),
          ]}
        />
      )

      expect(operativeHeadings()).toHaveLength(2)
      expect(workOrderHeadings(operativeCard('111111'))).toEqual(
        expect.arrayContaining(['Work order 10000001', 'Work order 10000003'])
      )
      expect(workOrderHeadings(operativeCard('222222'))).toEqual([
        'Work order 10000002',
      ])
    })

    it('orders operatives and their work orders by the most recent failure', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({
              id: 1,
              operativeId: '111111',
              workOrderId: '10000001',
              lastFailedAt: '2026-11-01T09:00:00Z',
            }),
            failedWorkOrderEvent({
              id: 2,
              operativeId: '222222',
              workOrderId: '10000002',
              lastFailedAt: '2026-11-02T09:00:00Z',
            }),
            failedWorkOrderEvent({
              id: 3,
              operativeId: '111111',
              workOrderId: '10000003',
              lastFailedAt: '2026-11-03T09:00:00Z',
            }),
          ]}
        />
      )

      expect(operativeHeadings()).toEqual([
        'Operative 111111',
        'Operative 222222',
      ])
      expect(workOrderHeadings(operativeCard('111111'))).toEqual([
        'Work order 10000003',
        'Work order 10000001',
      ])
    })
  })

  describe('operatives with many work orders', () => {
    const events = (count) =>
      Array.from({ length: count }, (_, i) =>
        failedWorkOrderEvent({ id: i + 1, workOrderId: `1000000${i + 1}` })
      )

    it('only shows two until show all is clicked', async () => {
      render(<FailedWorkOrders failedWorkOrderEvents={events(5)} />)

      expect(workOrderHeadings()).toHaveLength(2)
      expect(screen.getByText('Showing 2 of 5 work orders')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Show all' }))

      expect(workOrderHeadings()).toHaveLength(5)
      expect(screen.getByText('Showing 5 of 5 work orders')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))

      expect(workOrderHeadings()).toHaveLength(2)
    })

    it('has no show all button for two or fewer', () => {
      render(<FailedWorkOrders failedWorkOrderEvents={events(2)} />)

      expect(screen.getByText('Showing 2 of 2 work orders')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Show all' })
      ).not.toBeInTheDocument()
    })
  })

  describe('retrying all', () => {
    it('retries every pending and skipped work order, including hidden ones', async () => {
      retryFailedWorkOrderEvent.mockResolvedValue({ ok: true })

      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[1, 2, 3, 4, 5].map((id) =>
            failedWorkOrderEvent({
              id,
              status: { 4: 'Skipped', 5: 'Resolved' }[id] || 'Pending',
            })
          )}
        />
      )

      await userEvent.click(screen.getByRole('button', { name: 'Retry all' }))

      expect(
        screen.getByRole('heading', { name: 'Reprocess work orders' })
      ).toBeInTheDocument()
      expect(retryFailedWorkOrderEvent).not.toHaveBeenCalled()

      await userEvent.click(screen.getByRole('button', { name: 'Reprocess' }))

      expect(screen.getByRole('status')).toHaveTextContent(
        /4 of 4 work orders processed.*4 sent successfully/
      )
      expect(screen.getByRole('status')).not.toHaveTextContent('failed')
      expect(
        retryFailedWorkOrderEvent.mock.calls.map(([id]) => id).sort()
      ).toEqual([1, 2, 3, 4])
    })
  })

  describe('retrying one', () => {
    it('shows the error in the popup until it is closed', async () => {
      retryFailedWorkOrderEvent.mockResolvedValue({
        ok: false,
        error: 'Still broken',
      })
      render(
        <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
      )

      await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
      await userEvent.click(screen.getByRole('button', { name: 'Reprocess' }))

      expect(screen.getByText(/10003773: Still broken/)).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Close' }))

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('closes the popup when clicking outside it', async () => {
    render(
      <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
    )
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await userEvent.click(screen.getByText(/will likely fail again/))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('dialog'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  describe('filtering', () => {
    const events = () => [
      failedWorkOrderEvent({
        id: 1,
        operativeId: '111111',
        workOrderId: '10000001',
        status: 'Pending',
      }),
      failedWorkOrderEvent({
        id: 2,
        operativeId: '111111',
        workOrderId: '10000002',
        status: 'Resolved',
      }),
      failedWorkOrderEvent({
        id: 3,
        operativeId: '222222',
        workOrderId: '10000003',
        status: 'Resolved',
      }),
    ]

    it('shows every status by default', () => {
      render(<FailedWorkOrders failedWorkOrderEvents={events()} />)

      expect(operativeHeadings()).toHaveLength(2)
      expect(workOrderHeadings()).toHaveLength(3)
    })

    it('only shows pending errors when filtering by pending', () => {
      render(
        <FailedWorkOrders failedWorkOrderEvents={events()} status="Pending" />
      )

      expect(operativeHeadings()).toEqual(['Operative 111111'])
      expect(workOrderHeadings()).toEqual(['Work order 10000001'])
    })

    it('only shows resolved errors when filtering by resolved', () => {
      render(
        <FailedWorkOrders failedWorkOrderEvents={events()} status="Resolved" />
      )

      expect(operativeHeadings()).toHaveLength(2)
      expect(workOrderHeadings()).toEqual(
        expect.arrayContaining(['Work order 10000002', 'Work order 10000003'])
      )
      expect(workOrderHeadings()).toHaveLength(2)
    })

    it('only shows skipped errors, with a retry, when filtering by skipped', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            ...events(),
            failedWorkOrderEvent({
              id: 4,
              workOrderId: '10000004',
              status: 'Skipped',
            }),
          ]}
          status="Skipped"
        />
      )

      expect(workOrderHeadings()).toEqual(['Work order 10000004'])
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    })

    it('shows a message when no errors match the status', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[failedWorkOrderEvent({ status: 'Resolved' })]}
          status="Pending"
        />
      )

      expect(
        screen.getByText('There are no pending errors.')
      ).toBeInTheDocument()
    })
  })

  describe('details', () => {
    it('shows the details of the failed work order', () => {
      render(
        <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
      )

      expect(
        screen.getByText('No timesheet for the week closed')
      ).toBeInTheDocument()
      expect(screen.getByText('Closed 09/11/2026')).toBeInTheDocument()
      expect(
        screen.getByText('Last failed 10/11/2026 09:30')
      ).toBeInTheDocument()
      expect(screen.getByText('2 attempts to retry')).toBeInTheDocument()
      expect(screen.getByText('Pending')).toBeInTheDocument()
    })

    it('shows when there is no closed date', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[failedWorkOrderEvent({ closedAt: null })]}
        />
      )

      expect(screen.getByText('No closed date')).toBeInTheDocument()
    })

    it('links the work order to Repairs Hub', () => {
      render(
        <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
      )

      const link = screen.getByRole('link', { name: '10003773' })

      expect(link).toHaveAttribute(
        'href',
        'https://repairs-hub.test/work-orders/10003773'
      )
      expect(link).toHaveAttribute('target', '_blank')
    })

    it('links the operative to their page when they exist in bonus calc', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({ failureReason: 'TimesheetNotFound' }),
          ]}
        />
      )

      expect(screen.getByRole('link', { name: '123456' })).toHaveAttribute(
        'href',
        '/operatives/123456'
      )
    })

    it('does not link the operative when they have not been set up', () => {
      render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({ failureReason: 'OperativeNotFound' }),
          ]}
        />
      )

      expect(
        screen.getByRole('heading', { level: 2, name: 'Operative 123456' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: '123456' })
      ).not.toBeInTheDocument()
    })
  })
})
