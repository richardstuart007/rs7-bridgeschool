'use client'

//==============================================================================================
//  1) DESCRIPTION
//    NavLinks — the section link list for the nav rail/drawer (Home, quiz history, user, admin
//    cog when the session user is an admin), highlighting the active route via usePathname.
//
//    Parameters:
//      sessionInfo — the current structure_SessionsInfo (drives the admin link)
//      baseURL     — 'dashboard' | 'admin'
//==============================================================================================

import { useEffect, useState } from 'react'
import { structure_SessionsInfo } from '@/src/lib/tables/structures'
import { MyLink } from 'rs7-shared/MyLink'
import { usePathname } from 'next/navigation'
import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import {
  links_dashboard,
  links_dashboard_admin,
  links_admin
} from '@/src/ui/dashboard/dashboardMenu/nav_link_constants'

interface Props {
  sessionInfo: structure_SessionsInfo
  baseURL: string
  shrink: boolean
}
export default function NavLinks(props: Props) {
  const functionName = 'NavLinks'
  //
  //  Deconstruct props
  //
  const { baseURL, sessionInfo, shrink } = props
  const { si_admin } = sessionInfo
  //
  //  Current path
  //
  const pathname = usePathname()
  //
  // Define the Link type
  //
  type Link = {
    name: string
    href: string
    reference: string
    parent: string
  }
  //
  // Links with hrefUser
  //
  const [links, setLinks] = useState<Link[]>([])
  useEffect(() => {
    //
    //  Links authorised to Admin users only
    //
    let linksupdate
    baseURL === 'admin'
      ? (linksupdate = links_admin)
      : (linksupdate = si_admin ? links_dashboard.concat(links_dashboard_admin) : links_dashboard)
    //
    //  Remove current page link
    //
    const filtered = linksupdate.filter(link => link.href !== pathname)
    setLinks(filtered)
  }, [baseURL, si_admin, pathname])
  //--------------------------------------------------------------------------------
  //
  //  Button
  //
  const overrideClass_mylinkButton = [
    'justify-center',
    shrink ? 'h-8 md:h-8' : 'h-10 md:h-10',
    'bg-yellow-300',
    'hover:bg-yellow-400 hover:text-red-600',
    'w-full p-2'
  ].join(' ')
  //
  //  Text
  //
  const overrideClass_mylinkText = [
    'text-black',
    shrink ? 'text-xs' : 'text-sm',
    'hover:text-red-600'
  ].join(' ')
  //--------------------------------------------------------------------------------
  return (
    <>
      {links.map(link => {
        return (
          <MyLink
            key={link.name}
            href={{
              pathname: String(link.href),
              reference: String(link.reference)
            }}
            overrideClass={overrideClass_mylinkButton}
            caller={functionName}
          >
            {link.name === 'User' ? (
              <Cog6ToothIcon className='text-black h-5 w-5' />
            ) : (
              <p className={overrideClass_mylinkText}>{link.name}</p>
            )}
          </MyLink>
        )
      })}
    </>
  )
}
