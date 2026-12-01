import { render } from '@testing-library/react'
import Header from '../Header'
import UserContext from '../UserContext'
import { operativeManager } from 'factories/operative_manager'
import { dataAdmin } from 'factories/data_admin'

describe('Header', () => {
  const serviceName = 'DLO Bonus Scheme'

  describe('When user is signed in', () => {
    it('should render header content for managers', () => {
      const { getByText, getByRole } = render(
        <UserContext.Provider
          value={{
            user: operativeManager,
          }}
        >
          <Header serviceName={serviceName} />
        </UserContext.Provider>
      )

      expect(getByText(serviceName)).toBeInTheDocument()
      expect(getByRole('link', { name: 'Manage Bonus' })).toBeInTheDocument()
      expect(getByRole('link', { name: 'Search' })).toBeInTheDocument()
      expect(getByRole('link', { name: 'Sign out' })).toBeInTheDocument()
    })

    it('should not show Failed work orders to users without data admin permissions', () => {
      const { queryByText } = render(
        <UserContext.Provider
          value={{
            user: operativeManager,
          }}
        >
          <Header serviceName={serviceName} />
        </UserContext.Provider>
      )

      expect(queryByText('Failed work orders')).not.toBeInTheDocument()
    })

    it('should link Failed work orders for data admins', () => {
      const { getByRole } = render(
        <UserContext.Provider
          value={{
            user: dataAdmin,
          }}
        >
          <Header serviceName={serviceName} />
        </UserContext.Provider>
      )

      expect(
        getByRole('link', { name: 'Failed work orders' })
      ).toBeInTheDocument()
    })

    it('should not link Failed work orders when it is the current page', () => {
      const { getByText, queryByRole } = render(
        <UserContext.Provider
          value={{
            user: dataAdmin,
          }}
        >
          <Header serviceName={serviceName} currentPage="failed-work-orders" />
        </UserContext.Provider>
      )

      expect(
        queryByRole('link', { name: 'Failed work orders' })
      ).not.toBeInTheDocument()
      expect(getByText('Failed work orders')).toBeInTheDocument()
    })

    it('should not link Manage Bonus when it is the current page', () => {
      const { getByText, getByRole, queryByRole } = render(
        <UserContext.Provider
          value={{
            user: operativeManager,
          }}
        >
          <Header serviceName={serviceName} currentPage="manage" />
        </UserContext.Provider>
      )

      expect(
        queryByRole('link', { name: 'Manage Bonus' })
      ).not.toBeInTheDocument()
      expect(getByText('Manage Bonus')).toBeInTheDocument()
      expect(getByRole('link', { name: 'Search' })).toBeInTheDocument()
      expect(getByRole('link', { name: 'Sign out' })).toBeInTheDocument()
    })

    it('should not link Search when it is the current page', () => {
      const { getByText, getByRole, queryByRole } = render(
        <UserContext.Provider
          value={{
            user: operativeManager,
          }}
        >
          <Header serviceName={serviceName} currentPage="search" />
        </UserContext.Provider>
      )

      expect(getByRole('link', { name: 'Manage Bonus' })).toBeInTheDocument()
      expect(queryByRole('link', { name: 'Search' })).not.toBeInTheDocument()
      expect(getByText('Search')).toBeInTheDocument()
      expect(getByRole('link', { name: 'Sign out' })).toBeInTheDocument()
    })
  })

  describe('When user is not signed in', () => {
    it('should render service name without sign out link', () => {
      const { getByText, queryByText } = render(
        <UserContext.Provider
          value={{
            user: null,
          }}
        >
          <Header serviceName={serviceName} />
        </UserContext.Provider>
      )

      expect(getByText(serviceName)).toBeInTheDocument()
      expect(queryByText('Manage Bonus')).not.toBeInTheDocument()
      expect(queryByText('Search')).not.toBeInTheDocument()
      expect(queryByText('Sign out')).not.toBeInTheDocument()
    })
  })
})
