/// <reference types="cypress" />

const operativeCard = (operativeId) =>
  cy.contains('h2', `Operative ${operativeId}`).closest('li')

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

      cy.intercept(
        { method: 'GET', path: '/api/v1/failed-work-order-events' },
        { statusCode: 200, fixture: 'failed-work-orders/events.json' }
      ).as('get_failed_work_order_events')

      cy.visit('/failed-work-orders')
      cy.wait('@get_failed_work_order_events')
    })

    it('Groups the unresolved errors by operative', () => {
      cy.contains('h1', 'Failed work orders')

      cy.get('#failed-work-orders > li').should('have.length', 2)

      operativeCard('999999').within(() => {
        cy.get('h3').should('have.length', 2)
        cy.contains('h3', 'Work order 10003775')
        cy.contains('h3', 'Work order 10003774')
        cy.contains('Operative not set up in bonus scheme')
      })

      // The resolved error is hidden by default
      operativeCard('123456').within(() => {
        cy.get('h3').should('have.length', 1)
        cy.contains('h3', 'Work order 10003773')
      })

      cy.contains('Work order 10003772').should('not.exist')
    })

    it('Filters the errors by status', () => {
      cy.get('#status-filter').should('have.value', 'Pending')

      cy.get('#status-filter').select('Any status')

      operativeCard('123456').within(() => {
        cy.get('h3').should('have.length', 2)
        cy.contains('h3', 'Work order 10003772')
          .closest('li')
          .contains('Resolved')
      })

      cy.get('#status-filter').select('Resolved')

      cy.get('#failed-work-orders > li').should('have.length', 1)
      cy.contains('h3', 'Work order 10003772')
      cy.contains('h3', 'Work order 10003773').should('not.exist')
    })
  })
})
