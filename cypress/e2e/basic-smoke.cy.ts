/// <reference types="cypress" />

describe('Basic Smoke Tests', () => {
  it('should load the homepage', () => {
    cy.visit('/')
    cy.get('body').should('be.visible')
  })

  it('should navigate to upload page', () => {
    cy.visit('/upload')
    cy.get('body').should('be.visible')
  })

  it('should navigate to pricing page', () => {
    cy.visit('/pricing')
    cy.get('body').should('be.visible')
  })

  it('should navigate to features page', () => {
    cy.visit('/features')
    cy.get('body').should('be.visible')
  })

  it('should navigate to login page', () => {
    cy.visit('/login')
    cy.get('body').should('be.visible')
  })
})