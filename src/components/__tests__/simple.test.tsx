import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Simple test to verify Jest configuration
describe('Simple Tests', () => {
  test('basic math works', () => {
    expect(1 + 1).toBe(2)
  })

  test('can render a simple component', () => {
    render(<div>Hello World</div>)
    expect(screen.getByText('Hello World')).toBeInTheDocument()
  })
})