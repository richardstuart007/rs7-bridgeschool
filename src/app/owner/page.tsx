'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Page — /owner: rs7-shared <OwnerPage> with Logging, Cache, Session Storage and
//    Quiz Export tabs.
//==============================================================================================

import OwnerPage from 'rs7-shared/OwnerPage'
import OwnerTableLogging from 'rs7-shared/OwnerTableLogging'
import OwnerTableCache from 'rs7-shared/OwnerTableCache'
import OwnerTableSessionStorage from 'rs7-shared/OwnerTableSessionStorage'
import QuizExport from '@/src/ui/owner/quizExport/QuizExport'

export default function Page() {
  return (
    <OwnerPage
      tabs={[
        { label: 'Logging', content: <OwnerTableLogging /> },
        { label: 'Cache', content: <OwnerTableCache /> },
        { label: 'Session Storage', content: <OwnerTableSessionStorage /> },
        { label: 'Quiz Export', content: <QuizExport /> },
      ]}
    />
  )
}
