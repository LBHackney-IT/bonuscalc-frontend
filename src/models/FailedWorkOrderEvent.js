import dayjs from '@/utils/date'

const FAILURE_REASONS = {
  OperativeNotFound: 'Operative not set up in bonus scheme',
  TimesheetNotFound: 'No timesheet for the week closed',
}

export default class FailedWorkOrderEvent {
  constructor(attrs) {
    this.id = attrs.id
    this.workOrderId = attrs.workOrderId
    this.operativeId = attrs.operativeId
    this.failureReason = attrs.failureReason
    this.errorMessage = attrs.errorMessage
    this.closedAt = attrs.closedAt ? dayjs(attrs.closedAt) : null
    this.status = attrs.status
    this.attemptCount = attrs.attemptCount
    this.firstFailedAt = dayjs(attrs.firstFailedAt)
    this.lastFailedAt = dayjs(attrs.lastFailedAt)
    this.resolvedAt = attrs.resolvedAt ? dayjs(attrs.resolvedAt) : null
    this.resolvedBy = attrs.resolvedBy
  }

  get failureDescription() {
    return FAILURE_REASONS[this.failureReason] || this.failureReason
  }

  get canRetry() {
    return this.status === 'Pending' || this.status === 'Skipped'
  }

  get closedDate() {
    return this.closedAt?.format('DD/MM/YYYY')
  }

  get lastFailedDate() {
    return this.lastFailedAt.format('DD/MM/YYYY HH:mm')
  }

  // The operative has no page in bonus calc if they haven't been set up
  get attemptsDescription() {
    return this.attemptCount === 1
      ? '1 attempt to retry'
      : `${this.attemptCount} attempts to retry`
  }

  get hasOperativePage() {
    return this.failureReason !== 'OperativeNotFound'
  }

  get operativeUrl() {
    return `/operatives/${this.operativeId}`
  }
}
