/// <reference types="cypress" />

// Extend Cypress namespace for TypeScript
declare namespace Cypress {
  interface Chainable<Subject = any> {
    checkA11y(): Chainable<Subject>
    waitForPageLoad(): Chainable<Subject>
    login(email: string, password: string): Chainable<Subject>
    uploadFile(fileName: string, fileType?: string): Chainable<Subject>
  }
}

// Custom command for basic accessibility checks
Cypress.Commands.add('checkA11y', () => {
  // Check for proper heading structure
  cy.get('h1').should('exist')
  
  // Check that all images have alt text
  cy.get('img').each(($img) => {
    cy.wrap($img).should('have.attr', 'alt')
  })
  
  // Check that form inputs have labels
  cy.get('input').each(($input) => {
    const id = $input.attr('id')
    const ariaLabel = $input.attr('aria-label')
    const ariaLabelledBy = $input.attr('aria-labelledby')
    
    if (id) {
      cy.get(`label[for="${id}"]`).should('exist')
    } else if (!ariaLabel && !ariaLabelledBy) {
      // Input should have some form of labeling
      cy.wrap($input).parent().find('label').should('exist')
    }
  })
})

// Custom command to wait for page load
Cypress.Commands.add('waitForPageLoad', () => {
  cy.get('body').should('be.visible')
  cy.document().should('have.property', 'readyState', 'complete')
})

// Custom command for login (if authentication is implemented)
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/login')
  cy.get('input[type="email"]').type(email)
  cy.get('input[type="password"]').type(password)
  cy.get('button[type="submit"]').click()
  cy.url().should('not.include', '/login')
})

// Custom command for file upload
Cypress.Commands.add('uploadFile', (fileName: string, fileType?: string) => {
  cy.get('input[type="file"]').selectFile(`cypress/fixtures/${fileName}`, {
    force: true
  })
})