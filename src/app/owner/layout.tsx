//==============================================================================================
//  1) DESCRIPTION
//    Layout — /owner layout: delegates entirely to rs7-shared's <OwnerLayout>.
//
//    Parameters:
//      children — the routed /owner page
//==============================================================================================

import OwnerLayout from 'rs7-shared/OwnerLayout'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OwnerLayout>{children}</OwnerLayout>
}
