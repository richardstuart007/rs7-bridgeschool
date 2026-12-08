//==============================================================================================
//  1) DESCRIPTION
//    NotFound — Next.js 404 page: frown icon, message, and a "Go Back" link to /dashboard.
//==============================================================================================

import { MyLink } from 'rs7-shared/MyLink'
import { FaceFrownIcon } from '@heroicons/react/24/outline'

export default function NotFound() {
  const functionName = 'NotFound'
  return (
    <main className='flex h-full flex-col items-center justify-center gap-2'>
      <FaceFrownIcon className='w-10 text-gray-400' />
      <h2 className='text-xl font-semibold'>404 Not Found</h2>
      <p>Could not find the requested route</p>
      <MyLink
        href={{
          pathname: `/dashboard`,
          reference: 'dashboard'
        }}
        overrideClass='mt-4 rounded-md bg-blue-500 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-400'
        caller={functionName}
      >
        Go Back
      </MyLink>
    </main>
  )
}
