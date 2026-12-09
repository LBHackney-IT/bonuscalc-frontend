const STATUSES = [
  {
    status: 'Pending',
    description:
      'The work order has not been added to a timesheet.',
  },
  {
    status: 'Resolved',
    description:
      'The work order has since been added to a timesheet, so no further action is needed.',
  },
  {
    status: 'Skipped',
    description:
      'The work order is archived, so it was not added to a timesheet. It can still be retried.',
  },
]

const StatusKey = () => (
  <table className="govuk-table lbh-table govuk-!-margin-bottom-8">
    <tbody className="govuk-table__body">
      {STATUSES.map(({ status, description }) => (
        <tr key={status} className="govuk-table__row">
          <th scope="row" className="govuk-table__header">
            {status}
          </th>
          <td className="govuk-table__cell">{description}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

export default StatusKey
