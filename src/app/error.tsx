'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Error — Next.js route error boundary: logs the error and shows a "Try again" button that
//    calls `reset()`.
//
//    Parameters:
//      error — the thrown error (with optional `digest`)
//      reset — re-renders the route segment
//==============================================================================================

import { useEffect } from 'react'
import { MyButton } from 'rs7-shared/MyButton'

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className='flex min-h-screen flex-col items-center justify-center'>
      <h2 className='text-center'>Something went wrong!</h2>
      <p className='mt-2 text-sm text-gray-500'>
        {process.env.NODE_ENV !== 'production' && error.message}
      </p>
      <MyButton
        overrideClass='mt-4 rounded-md bg-blue-500 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-400'
        onClick={
          // Attempt to recover by trying to re-render the route
          () => reset()
        }
      >
        Try again
      </MyButton>
    </main>
  )
}
