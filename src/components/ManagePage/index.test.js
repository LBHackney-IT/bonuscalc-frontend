import axios from 'axios'
import { render, screen, waitFor } from '@testing-library/react'
import { SWRConfig } from 'swr'
import ManagePage from '.'

const client = axios.create()

const pendingEvent = {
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
}

const user = {
  name: 'An Operative Manager',
  hasWeekManagerPermissions: false,
  hasAuthorisationsManagerPermissions: false,
}

const renderPage = (section) =>
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <ManagePage user={user} section={section}>
        <p>Page content</p>
      </ManagePage>
    </SWRConfig>
  )

describe('ManagePage', () => {
  beforeEach(() => {
    client.get.mockReset()
    client.get.mockImplementation(async (url) => ({
      status: 200,
      data: url === '/failed-work-order-events' ? [pendingEvent] : [],
    }))
  })

  describe('failed work orders alert', () => {
    it('renders on the weeks page', async () => {
      renderPage('weeks')

      expect(
        await screen.findByText('Please review unprocessed work orders')
      ).toBeInTheDocument()
    })

    it.each(['periods', 'bands', 'authorisations'])(
      'does not render on the %s page',
      async (section) => {
        renderPage(section)

        // Wait for the menu to load so any alert would have had time to appear
        await screen.findByText('Open weeks')
        await waitFor(() => expect(client.get).toHaveBeenCalled())

        expect(
          screen.queryByText('Please review unprocessed work orders')
        ).not.toBeInTheDocument()
        expect(client.get).not.toHaveBeenCalledWith('/failed-work-order-events')
      }
    )
  })
})
