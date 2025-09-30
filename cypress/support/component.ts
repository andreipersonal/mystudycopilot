// ***********************************************************
// This example support/component.ts is processed and
// loaded automatically before your component test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

// Import commands.js using ES2015 syntax:
import './commands'

// Import global styles that might be needed for component testing
import '../../src/app/globals.css'

// Example use:
// import { mount } from 'cypress/react18'
// 
// Cypress.Commands.add('mount', mount)

// Add component-specific error handling
Cypress.on('uncaught:exception', (err, runnable) => {
  // Handle component-specific errors
  if (err.message.includes('ResizeObserver loop limit exceeded')) {
    return false
  }
  return true
})