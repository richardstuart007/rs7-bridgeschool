'use client'

//==============================================================================================
//  1) DESCRIPTION
//    NavTop — the dashboard top bar: a hamburger that opens <NavDrawer> plus a back arrow.
//
//    Parameters:
//      baseURL — 'dashboard' | 'admin' — which section the drawer links belong to
//==============================================================================================

import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Bars3Icon, ArrowLeftIcon } from '@heroicons/react/24/outline'
import NavDrawer from '@/src/ui/dashboard/dashboardMenu/NavDrawer'
import { MyButton } from 'rs7-shared/MyButton'

//
//  Icon button look for the top bar: 40px square, transparent, grey on hover
//  (md:h-10 / md:px-0 needed because MyButton defaults to h-6 md:h-8 / px-1 md:px-2)
//
const NAV_ICON_BUTTON_CLASS = 'h-10 md:h-10 w-10 px-0 md:px-0 rounded bg-transparent hover:bg-gray-100'

interface Props {
  baseURL: string
}

const BACK_ROUTES: Record<string, string> = {
  '/dashboard/reference_select': '/dashboard',
  '/dashboard/quiz-review':      '/dashboard/history',
  '/dashboard/quiz':             '/dashboard',
  '/dashboard/history':          '/dashboard',
  '/dashboard/graphs':           '/dashboard',
  '/dashboard/user':             '/dashboard',
  '/dashboard/colourtest':       '/dashboard',
}

export default function NavTop(props: Props) {
  const { baseURL } = props
  const [drawerOpen, setDrawerOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const backDestination = Object.entries(BACK_ROUTES).find(([r]) => pathname.startsWith(r))?.[1]

  useEffect(() => {
    //
    //  Close drawer on Escape key
    //
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      <div className='flex items-center border-b border-gray-200 px-4 py-2'>
        <MyButton
          onClick={() => setDrawerOpen(true)}
          overrideClass={NAV_ICON_BUTTON_CLASS}
          aria-label='Open menu'
        >
          <Bars3Icon className='h-6 w-6 text-gray-700' />
        </MyButton>
        {backDestination && (
          <MyButton
            onClick={() => router.push(backDestination)}
            overrideClass={NAV_ICON_BUTTON_CLASS}
            aria-label='Go back'
          >
            <ArrowLeftIcon className='h-5 w-5 text-gray-700' />
          </MyButton>
        )}
        <span className='ml-3 text-sm font-semibold text-gray-700'>Bridge School</span>
      </div>
      <NavDrawer baseURL={baseURL} isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  )
}
