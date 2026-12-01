import { render, within } from '@testing-library/react'
import FailedWorkOrders from '.'
import { FailedWorkOrderEvent } from '@/models'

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
    it('shows a message instead of the table', () => {
      const { getByText, queryByRole } = render(
        <FailedWorkOrders failedWorkOrderEvents={[]} />
      )

      expect(getByText('There are no failed work orders.')).toBeInTheDocument()
      expect(queryByRole('table')).not.toBeInTheDocument()
    })
  })

  describe('when there are failed work orders', () => {
    it('shows a row for each failed work order', () => {
      const { getAllByRole, queryByText } = render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({ id: 1, workOrderId: '10003773' }),
            failedWorkOrderEvent({ id: 2, workOrderId: '10003774' }),
          ]}
        />
      )

      // The header row plus one row per failed work order
      expect(getAllByRole('row')).toHaveLength(3)
      expect(
        queryByText('There are no failed work orders.')
      ).not.toBeInTheDocument()
    })

    it('shows the details of the failed work order', () => {
      const { getAllByRole } = render(
        <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
      )

      const row = getAllByRole('row')[1]
      const cells = within(row).getAllByRole('cell')

      expect(cells[0]).toHaveTextContent('10003773')
      expect(cells[1]).toHaveTextContent('123456')
      expect(cells[2]).toHaveTextContent('No timesheet for the week closed')
      expect(cells[3]).toHaveTextContent('09/11/2026')
      expect(cells[4]).toHaveTextContent('10/11/2026 09:30')
      expect(cells[5]).toHaveTextContent('2')
      expect(cells[6]).toHaveTextContent('Pending')
    })

    it('links the work order to Repairs Hub', () => {
      const { getByRole } = render(
        <FailedWorkOrders failedWorkOrderEvents={[failedWorkOrderEvent()]} />
      )

      const link = getByRole('link', { name: '10003773' })

      expect(link).toHaveAttribute(
        'href',
        'https://repairs-hub.test/work-orders/10003773'
      )
      expect(link).toHaveAttribute('target', '_blank')
    })

    it('links the operative to their page when they exist in bonus calc', () => {
      const { getByRole } = render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({ failureReason: 'TimesheetNotFound' }),
          ]}
        />
      )

      expect(getByRole('link', { name: '123456' })).toHaveAttribute(
        'href',
        '/operatives/123456'
      )
    })

    it('does not link the operative when they have not been set up', () => {
      const { getAllByRole, queryByRole } = render(
        <FailedWorkOrders
          failedWorkOrderEvents={[
            failedWorkOrderEvent({ failureReason: 'OperativeNotFound' }),
          ]}
        />
      )

      const operativeCell = within(getAllByRole('row')[1]).getAllByRole(
        'cell'
      )[1]

      expect(operativeCell).toHaveTextContent('123456')
      expect(queryByRole('link', { name: '123456' })).not.toBeInTheDocument()
    })

    it('shows a dash when there is no closed date', () => {
      const { getAllByRole } = render(
        <FailedWorkOrders
          failedWorkOrderEvents={[failedWorkOrderEvent({ closedAt: null })]}
        />
      )

      const closedCell = within(getAllByRole('row')[1]).getAllByRole('cell')[3]

      expect(closedCell).toHaveTextContent('–')
    })
  })
})
