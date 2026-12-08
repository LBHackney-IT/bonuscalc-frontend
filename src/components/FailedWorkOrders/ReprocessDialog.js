import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import Button from '@/components/Button'
import LinkButton from '@/components/LinkButton'
import Spinner from '@/components/Spinner'
import ErrorMessage from '@/components/ErrorMessage'
import { retryFailedWorkOrderEvent } from '@/utils/apiClient'

const ReprocessDialog = ({ events, onClose }) => {
  const ref = useRef(null)
  const isClosed = useRef(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processed, setProcessed] = useState(0)
  const [failures, setFailures] = useState([])

  const isFinished = processed === events.length
  const noun = events.length === 1 ? 'work order' : 'work orders'

  useEffect(() => {
    const dialog = ref.current
    isClosed.current = false

    // showModal is not available in every environment, such as jsdom
    if (dialog.showModal) {
      dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }

    return () => {
      isClosed.current = true
    }
  }, [])

  // The API retries one event at a time, so they are sent one after another
  const onReprocess = async () => {
    setIsProcessing(true)

    for (const event of events) {
      // Closing the popup stops anything not yet sent
      if (isClosed.current) return

      const result = await retryFailedWorkOrderEvent(event.id)

      if (!result.ok) {
        setFailures((previous) => [...previous, { event, error: result.error }])
      }

      setProcessed((count) => count + 1)
    }

    setIsProcessing(false)
  }

  return (
    <dialog
      ref={ref}
      className="bc-failed-work-orders__dialog"
      aria-labelledby="reprocess-dialog-title"
      onClick={(e) => {
        // The content fills the dialog, so this is a click on the backdrop
        if (e.target === e.currentTarget) onClose()
      }}
      onClose={onClose}
    >
      <div className="bc-failed-work-orders__dialog-content">
        <h2 className="lbh-heading-h3" id="reprocess-dialog-title">
          Reprocess {noun}
        </h2>
        <p className="lbh-body-s">
          Resending {events.length === 1 ? 'this job' : 'these jobs'} will
          reprocess {events.length === 1 ? 'it' : 'them'} within bonus calc. If
          you haven’t resolved the underlying issue,{' '}
          {events.length === 1 ? 'it' : 'they'} will likely fail again.
        </p>
        <p className="lbh-body-s">
          Updates happen in the background, so you may not see the changes
          straight away.
        </p>

        <div
          className="lbh-body-s bc-failed-work-orders__dialog-progress"
          role="status"
        >
          <div>
            {isProcessing || isFinished
              ? `${processed} of ${events.length} ${noun} processed`
              : `${events.length} ${noun} will be processed`}
          </div>
          {isFinished && (
            <>
              {failures.length < events.length && (
                <div>{events.length - failures.length} sent successfully</div>
              )}
              {failures.length > 0 && <div>{failures.length} failed</div>}
            </>
          )}
        </div>

        {isProcessing && <Spinner />}

        {failures.map(({ event, error }) => (
          <ErrorMessage
            key={event.id}
            description={`Work order ${event.workOrderId}: ${error}`}
          />
        ))}

        <div className="bc-failed-work-orders__dialog-actions">
          {isFinished ? (
            <LinkButton onClick={onClose}>Close</LinkButton>
          ) : (
            <>
              <Button
                className="govuk-!-margin-0"
                onClick={onReprocess}
                disabled={isProcessing}
              >
                Reprocess
              </Button>
              {!isProcessing && (
                <LinkButton onClick={onClose}>Cancel</LinkButton>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

ReprocessDialog.propTypes = {
  events: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
}

export default ReprocessDialog
