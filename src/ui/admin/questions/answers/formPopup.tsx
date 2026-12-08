'use client'

//==============================================================================================
//  1) DESCRIPTION
//    FormPopup — modal wrapper: renders the question answers <Form> inside <MyPopup>, closing the
//    popup (via onClose) once the form reports a successful update.
//
//    Parameters:
//      isOpen   — whether the modal is shown
//      onClose  — called to close the modal (also on form success)
//      record / *Record / selected_* — passed straight through to <Form> where present
//==============================================================================================

import MyPopup from 'rs7-shared/MyPopup'
import Form from '@/src/ui/admin/questions/answers/form'
import { table_Questions } from '@/src/lib/tables/definitions'

interface Props {
  record: table_Questions | null
  isOpen: boolean
  onClose: () => void
}

export default function FormPopup({ record, isOpen, onClose }: Props) {
  return (
    <MyPopup isOpen={isOpen} onClose={onClose} overrideClass='max-w-2xl'>
      <Form record={record} onSuccess={handleSuccess} shouldCloseOnUpdate={true} />
    </MyPopup>
  )
  //
  // Close the popup on success
  //
  function handleSuccess() {
    onClose()
  }
}
