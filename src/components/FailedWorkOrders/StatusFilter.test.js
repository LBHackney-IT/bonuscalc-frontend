import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StatusFilter, { ANY_STATUS } from './StatusFilter'

describe('StatusFilter', () => {
  it('has any status selected', () => {
    render(<StatusFilter value={ANY_STATUS} onChange={jest.fn()} />)

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue(
      ANY_STATUS
    )
    expect(screen.getByRole('option', { name: 'Any status' }).selected).toBe(
      true
    )
  })

  it('offers any status, pending and resolved', () => {
    render(<StatusFilter value={ANY_STATUS} onChange={jest.fn()} />)

    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['Any status', 'Pending', 'Resolved'])
  })

  it.each(['Pending', 'Resolved'])(
    'calls onChange when %s is selected',
    async (status) => {
      const onChange = jest.fn((e) => e.target.value)

      render(<StatusFilter value={ANY_STATUS} onChange={onChange} />)

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Status' }),
        status
      )

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveReturnedWith(status)
    }
  )
})
