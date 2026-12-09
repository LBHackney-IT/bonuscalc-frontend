import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReprocessDialog from './ReprocessDialog'
import { retryFailedWorkOrderEvent } from '@/utils/apiClient'

jest.mock('@/utils/apiClient', () => ({
  retryFailedWorkOrderEvent: jest.fn(),
}))

const events = [
  { id: 1, workOrderId: '10000001' },
  { id: 2, workOrderId: '10000002' },
]

const click = (name) => userEvent.click(screen.getByRole('button', { name }))

describe('ReprocessDialog', () => {
  beforeEach(() => retryFailedWorkOrderEvent.mockReset())

  it('explains what will happen before anything is sent', () => {
    render(<ReprocessDialog events={events} onClose={jest.fn()} />)

    expect(
      screen.getByRole('heading', { name: 'Reprocess work orders' })
    ).toBeInTheDocument()
    expect(screen.getByText(/will likely fail again/)).toBeInTheDocument()
    expect(
      screen.getByText(/Updates happen in the background/)
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      '2 work orders will be processed'
    )
    expect(retryFailedWorkOrderEvent).not.toHaveBeenCalled()
  })

  it('shows progress and then the successes and failures', async () => {
    let finishSecond
    retryFailedWorkOrderEvent
      .mockResolvedValueOnce({ ok: true })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finishSecond = resolve
        })
      )
    render(<ReprocessDialog events={events} onClose={jest.fn()} />)

    await click('Reprocess')

    expect(screen.getByRole('status')).toHaveTextContent(
      '1 of 2 work orders processed'
    )
    expect(screen.getByRole('button', { name: 'Reprocess' })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'Cancel' })
    ).not.toBeInTheDocument()

    await act(async () => finishSecond({ ok: false, error: 'Still broken' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      '2 of 2 work orders processed1 sent successfully1 failed'
    )
    expect(screen.getByText(/10000002: Still broken/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })

  it('does not mention successes when everything fails', async () => {
    retryFailedWorkOrderEvent.mockResolvedValue({ ok: false, error: 'Broken' })
    render(<ReprocessDialog events={events} onClose={jest.fn()} />)

    await click('Reprocess')

    expect(screen.getByRole('status')).toHaveTextContent('2 failed')
    expect(screen.getByRole('status')).not.toHaveTextContent('successfully')
  })

  it('does not send anything else once closed', async () => {
    let finishFirst
    retryFailedWorkOrderEvent.mockReturnValueOnce(
      new Promise((resolve) => {
        finishFirst = resolve
      })
    )
    const { unmount } = render(
      <ReprocessDialog events={events} onClose={jest.fn()} />
    )
    await click('Reprocess')

    unmount()
    await act(async () => finishFirst({ ok: true }))

    expect(retryFailedWorkOrderEvent).toHaveBeenCalledTimes(1)
  })

  it('closes when cancelled', async () => {
    const onClose = jest.fn()
    render(<ReprocessDialog events={events} onClose={onClose} />)

    await click('Cancel')

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
