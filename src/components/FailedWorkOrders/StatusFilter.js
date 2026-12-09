import PropTypes from 'prop-types'

export const ANY_STATUS = 'Any'

const OPTIONS = [
  { value: ANY_STATUS, label: 'Any status' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Skipped', label: 'Skipped' },
]

const StatusFilter = ({ value, onChange }) => (
  <div className="bc-failed-work-orders__filters govuk-form-group lbh-form-group">
    <label className="govuk-label lbh-label" htmlFor="status-filter">
      Status
    </label>
    <select
      className="govuk-select lbh-select"
      id="status-filter"
      name="status-filter"
      value={value}
      onChange={onChange}
    >
      {OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
)

StatusFilter.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
}

export default StatusFilter
