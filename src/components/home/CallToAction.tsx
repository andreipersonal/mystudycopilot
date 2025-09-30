import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function CallToAction() {
  return (
    <section className="py-16 md:py-24">
      <div className="container">
        <div className="bg-tiffanyBlue rounded-2xl shadow-lg p-8 md:p-12">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-6">
              Ready to Transform Your Study Experience?
            </h2>
            <p className="text-lg text-white/90 mb-8">
              Join thousands of students who are already using StudyCopilot to learn more efficiently and effectively.
            </p>
            <Link href="/auth">
              <Button size="lg" variant="secondary" className="font-medium">
                Get Started for Free
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
