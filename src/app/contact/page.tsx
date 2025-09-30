'use client'

import React from 'react'; // Explicit import workaround

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Mail, MapPin, Phone } from 'lucide-react'

export default function ContactPage() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormState({
      ...formState,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false)
      setIsSubmitted(true)
      setFormState({
        name: '',
        email: '',
        subject: '',
        message: ''
      })
    }, 1500)
  }

  return (
    <div className="py-12 md:py-16">
      <div className="container">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Get in Touch
          </h1>
          <p className="text-lg text-foreground"> {/* Changed from muted */}
            Have questions or feedback? We'd love to hear from you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Send Us a Message</h2>

            {isSubmitted ? (
              <Card className="p-8 bg-tiffanyBlue/10 border-tiffanyBlue text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-tiffanyBlue text-white mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2">Message Sent!</h3>
                <p className="text-muted-foreground mb-4">
                  Thank you for reaching out. We'll get back to you as soon as possible.
                </p>
                <Button onClick={() => setIsSubmitted(false)} variant="outline">
                  Send Another Message
                </Button>
              </Card>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Your Name</Label>
                    <Input
                      id="name"
                      name="name"
                      placeholder="John Doe"
                      required
                      value={formState.name}
                      onChange={handleChange}
                      className="bg-black text-white shadow-[0_0_8px_#0ABABA] focus:shadow-[0_0_12px_2px_#0ABABA] transition-shadow duration-300" // Black bg, white text, Tiffany shadow
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="john@example.com"
                      required
                      value={formState.email}
                      onChange={handleChange}
                      className="bg-black text-white shadow-[0_0_8px_#0ABABA] focus:shadow-[0_0_12px_2px_#0ABABA] transition-shadow duration-300" // Black bg, white text, Tiffany shadow
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    name="subject"
                    placeholder="How can we help you?"
                    required
                    value={formState.subject}
                    onChange={handleChange}
                    className="bg-black text-white shadow-[0_0_8px_#0ABABA] focus:shadow-[0_0_12px_2px_#0ABABA] transition-shadow duration-300" // Black bg, white text, Tiffany shadow
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    name="message"
                    placeholder="Enter your message here..."
                    rows={5}
                    required
                    value={formState.message}
                    onChange={handleChange}
                    className="bg-black text-white shadow-[0_0_8px_#0ABABA] focus:shadow-[0_0_12px_2px_#0ABABA] transition-shadow duration-300" // Black bg, white text, Tiffany shadow
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate" // Added neon style
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            )}
          </div>

          {/* Contact Information */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Contact Information</h2>

            <div className="space-y-8">
              <div className="bg-muted/30 p-6 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Office Hours</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="font-medium">Weekdays</p>
                    <p className="text-muted-foreground">9:00 AM - 6:00 PM EST</p>
                  </div>
                  <div>
                    <p className="font-medium">Weekends</p>
                    <p className="text-muted-foreground">Closed</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-tiffanyBlue/10 p-2 rounded-lg mr-4">
                    <Mail className="h-5 w-5 text-tiffanyBlue" />
                  </div>
                  <div>
                    <p className="font-medium">Email Us</p>
                    <a href="mailto:paraschivandrei.personal@gmail.com" className="text-tiffanyBlue hover:underline">
                      paraschivandrei.personal@gmail.com
                    </a>
                  </div>
                </div>
{/* Removed Phone Number Section */}

                <div className="flex items-start">
                  <div className="bg-tiffanyBlue/10 p-2 rounded-lg mr-4">
                    <MapPin className="h-5 w-5 text-tiffanyBlue" />
                  </div>
                  <div>
                    <p className="font-medium">Visit Us</p>
                    <address className="text-foreground not-italic"> {/* Changed from muted */}
                      On the knowledge axioma
                    </address>
                  </div>
                </div>
              </div>

              <div className="bg-muted/30 p-6 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Follow Us</h3>
                <div className="flex space-x-4">
                  <a href="#" className="bg-background p-2 rounded-full text-tiffanyBlue hover:bg-tiffanyBlue hover:text-white transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
                    </svg>
                  </a>
                  <a href="#" className="bg-background p-2 rounded-full text-tiffanyBlue hover:bg-tiffanyBlue hover:text-white transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line>
                    </svg>
                  </a>
                  <a href="#" className="bg-background p-2 rounded-full text-tiffanyBlue hover:bg-tiffanyBlue hover:text-white transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                      <rect width="4" height="12" x="2" y="9"></rect>
                      <circle cx="4" cy="4" r="2"></circle>
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
