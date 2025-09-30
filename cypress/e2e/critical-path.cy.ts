/// <reference types="cypress" />

describe('Critical User Paths - End-to-End Tests', () => {
  beforeEach(() => {
    // Visit the application
    cy.visit('/')
    
    // Wait for the page to load
    cy.get('body').should('be.visible')
  })

  describe('Homepage and Navigation', () => {
    it('should load the homepage successfully', () => {
      cy.get('body').should('contain.text', 'StudyCopilot')
      cy.get('nav').should('be.visible')
    })

    it('should navigate to key pages', () => {
      // Test navigation to features page
      cy.contains('Features').click()
      cy.url().should('include', '/features')
      
      // Test navigation to pricing page
      cy.visit('/')
      cy.contains('Pricing').click()
      cy.url().should('include', '/pricing')
      
      // Test navigation to upload page
      cy.visit('/')
      cy.contains('Get Started').click()
      cy.url().should('include', '/upload')
    })
  })

  describe('Upload Functionality', () => {
    beforeEach(() => {
      cy.visit('/upload')
    })

    it('should display upload interface', () => {
      cy.get('body').should('be.visible')
      cy.contains('Upload').should('be.visible')
    })

    it('should show processing options', () => {
      cy.get('body').should('be.visible')
      cy.contains('Flashcards').should('be.visible')
      cy.contains('Quizzes').should('be.visible')
      cy.contains('Tests').should('be.visible')
      cy.contains('Brainrot').should('be.visible')
    })
  })

  describe('Authentication Flow', () => {
    it('should display login page', () => {
      cy.visit('/login')
      cy.get('body').should('be.visible')
      cy.contains('Login').should('be.visible')
    })

    it('should display register page', () => {
      cy.visit('/register')
      cy.get('body').should('be.visible')
      cy.contains('Register').should('be.visible')
    })
  })

  describe('Pricing and Payment', () => {
    it('should display pricing information', () => {
      cy.visit('/pricing')
      cy.get('body').should('be.visible')
      cy.contains('Pricing').should('be.visible')
    })

    it('should display payment page', () => {
      cy.visit('/payment')
      cy.get('body').should('be.visible')
    })
  })

  describe('Accessibility', () => {
    it('should have proper heading structure', () => {
      cy.visit('/')
      cy.get('h1, h2, h3, h4, h5, h6').should('exist')
    })

    it('should be keyboard navigable', () => {
      cy.visit('/')
      cy.get('body').type('{tab}')
      cy.focused().should('be.visible')
    })
  })

  describe('Error Handling', () => {
    it('should handle 404 pages gracefully', () => {
      cy.visit('/non-existent-page', { failOnStatusCode: false })
      cy.get('body').should('be.visible')
    })
  })

  describe('Core Feature Integration', () => {
    it('should handle concurrent user interactions', () => {
      cy.visit('/')
      cy.get('body').should('be.visible')
      
      // Test multiple rapid clicks
      cy.contains('Features').click()
      cy.go('back')
      cy.contains('Pricing').click()
      cy.go('back')
      
      cy.get('body').should('contain.text', 'StudyCopilot')
    })
  })
})