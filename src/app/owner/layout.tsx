//==============================================================================================
//  1) DESCRIPTION
//    Layout — /owner layout: rs7-shared's <OwnerLayout> inside a scroll area.
//
//    Parameters:
//      children — the routed /owner page
//
//  2) NOTES
//    The root <body> is overflow-hidden flex flex-col h-dvh, so a tall /owner tab is clipped
//    unless it scrolls itself. The wrapper takes the remaining body height and scrolls.
//
//  3) CHANGE HISTORY
//    2026-12-18 — wrapped in a flex-1 min-h-0 overflow-y-auto scroll area
//==============================================================================================

import OwnerLayout from 'rs7-shared/OwnerLayout'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex-1 min-h-0 overflow-y-auto'>
      <OwnerLayout>{children}</OwnerLayout>
    </div>
  )
}
