/// <reference types="cypress" />

describe('Viewing failed work orders', () => {
  context('When logged in without data admin permissions', () => {
    beforeEach(() => {
      cy.login('an.operative_manager')
    })

    it('Redirects away from the page and does not show it in the header', () => {
      cy.visit('/failed-work-orders')

      // Users with other permissions are sent back to the home page
      cy.url().should('contain', '/manage/weeks')

      cy.get('.lbh-header__links').should('not.contain', 'Failed work orders')
    })
  })

  context('When logged in as a data admin', () => {
    beforeEach(() => {
      cy.login('a.data_admin')
    })

    it('Shows the failed work orders', () => {
      cy.intercept(
        {
          method: 'GET',
          path: '/api/v1/failed-work-order-events',
        },
        { statusCode: 200, fixture: 'failed-work-orders/events.json' }
      ).as('get_failed_work_order_events')

      cy.visit('/failed-work-orders')
      cy.wait('@get_failed_work_order_events')

      cy.contains('h1', 'Failed work orders')

      cy.get('#failed-work-orders tbody tr').should('have.length', 2)

      cy.get('#failed-work-orders tbody tr:nth-child(1)').within(() => {
        cy.contains('td', '10003774')
        cy.contains('td', '999999')
        cy.contains('td', 'Operative not set up in bonus scheme')
        cy.contains('td', 'Pending')
      })

      cy.get('#failed-work-orders tbody tr:nth-child(2)').within(() => {
        cy.contains('td', '10003773')
        cy.contains('td', '123456')
        cy.contains('td', 'No timesheet for the week closed')
        cy.contains('td', 'Resolved')
      })
    })
  })
})
