'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'

const PizzaPollApp = dynamic(
  () => import('@/components/pizza-poll/PizzaPollApp'),
  {
    ssr: false,
  }
)

function LoadingFallback() {
  return (
    <div className='min-h-screen bg-background'>
      <div className='container mx-auto px-4 py-8'>
        <div className='max-w-4xl mx-auto'>
          <div className='text-center'>
            <h1 className='text-4xl font-bold text-gray-700 mb-6'>
              Should we order pizza?
            </h1>
            <div className='text-sm text-muted-foreground'>Loading...</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <div suppressHydrationWarning>
      <Suspense fallback={<LoadingFallback />}>
        <PizzaPollApp />
      </Suspense>
    </div>
  )
}
