import FailedWorkOrderEvent from './FailedWorkOrderEvent'

const attrs = (overrides = {}) => ({
  id: 1,
  workOrderId: '10003773',
  operativeId: '123456',
  failureReason: 'TimesheetNotFound',
  errorMessage:
    'Operative 123456 has no timesheet for the week the work order was closed in',
  closedAt: '2021-11-09T12:00:00Z',
  status: 'Pending',
  attemptCount: 2,
  firstFailedAt: '2021-11-09T12:05:00Z',
  lastFailedAt: '2021-11-10T09:30:00Z',
  resolvedAt: null,
  resolvedBy: null,
  ...overrides,
})

describe('FailedWorkOrderEvent', () => {
  describe('.failureDescription', () => {
    test('describes an operative that has not been set up', () => {
      const event = new FailedWorkOrderEvent(
        attrs({ failureReason: 'OperativeNotFound' })
      )

      expect(event.failureDescription).toBe(
        'Operative not set up in bonus scheme'
      )
    })

    test('describes a missing timesheet', () => {
      const event = new FailedWorkOrderEvent(
        attrs({ failureReason: 'TimesheetNotFound' })
      )

      expect(event.failureDescription).toBe('No timesheet for the week closed')
    })

    test('falls back to the raw reason when it is not recognised', () => {
      const event = new FailedWorkOrderEvent(
        attrs({ failureReason: 'SomethingElse' })
      )

      expect(event.failureDescription).toBe('SomethingElse')
    })
  })

  describe('.closedDate', () => {
    test('formats the closed date', () => {
      expect(new FailedWorkOrderEvent(attrs()).closedDate).toBe('09/11/2021')
    })

    test('is undefined when there is no closed date', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ closedAt: null })).closedDate
      ).toBeUndefined()
    })
  })

  describe('.lastFailedDate', () => {
    test('formats the date and time of the last failure', () => {
      expect(new FailedWorkOrderEvent(attrs()).lastFailedDate).toBe(
        '10/11/2021 09:30'
      )
    })
  })

  describe('.attemptsDescription', () => {
    test('uses the singular for one attempt', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ attemptCount: 1 })).attemptsDescription
      ).toBe('1 attempt to retry')
    })

    test('uses the plural for more than one attempt', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ attemptCount: 4 })).attemptsDescription
      ).toBe('4 attempts to retry')
    })
  })

  describe('.isPending', () => {
    test('is true when the error has not been resolved', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ status: 'Pending' })).isPending
      ).toBe(true)
    })

    test('is false when the error has been resolved', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ status: 'Resolved' })).isPending
      ).toBe(false)
    })
  })

  describe('.hasOperativePage', () => {
    test('is false when the operative has not been set up', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ failureReason: 'OperativeNotFound' }))
          .hasOperativePage
      ).toBe(false)
    })

    test('is true for other failures', () => {
      expect(
        new FailedWorkOrderEvent(attrs({ failureReason: 'TimesheetNotFound' }))
          .hasOperativePage
      ).toBe(true)
    })
  })

  describe('.operativeUrl', () => {
    test('links to the operative page', () => {
      expect(new FailedWorkOrderEvent(attrs()).operativeUrl).toBe(
        '/operatives/123456'
      )
    })
  })
})
