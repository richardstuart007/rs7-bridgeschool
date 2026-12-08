'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Form — the owner add/edit form (client). Drives useActionState(Action), renders the
//    fields and the submit button, and calls onSuccess() once the action reports
//    databaseUpdated (when shouldCloseOnUpdate).
//
//    Parameters:
//      onSuccess           — called after a successful update (used to close the popup)
//      shouldCloseOnUpdate — defaults to true
//==============================================================================================

import { useState, useActionState } from 'react'
import { ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { MyButton } from 'rs7-shared/MyButton'
import { useFormStatus } from 'react-dom'
import { Action } from '@/src/ui/admin/owner/form-action'
import { MyInput } from 'rs7-shared/MyInput'

interface FormProps {
  onSuccess: () => void
  shouldCloseOnUpdate?: boolean
}

export default function Form({ onSuccess, shouldCloseOnUpdate = true }: FormProps) {
  const initialState = { message: null, errors: {}, databaseUpdated: false }
  const [formState, formAction] = useActionState(Action, initialState)
  //
  //  State and Initial values
  //
  const [ow_owner, setow_owner] = useState('')
  //-------------------------------------------------------------------------
  //  Update MyButton
  //-------------------------------------------------------------------------
  function UpdateMyButton() {
    //
    //  Display the button
    //
    const { pending } = useFormStatus()
    return (
      <MyButton overrideClass='mt-2 w-72  px-4 justify-center' aria-disabled={pending}>
        {' '}
        Create
      </MyButton>
    )
  }
  //-------------------------------------------------------------------------
  //
  // Close the popup if the update was successful
  //
  if (formState.databaseUpdated && shouldCloseOnUpdate) {
    onSuccess()
    return null
  }

  return (
    <form action={formAction} className='space-y-3 '>
      <div className='flex-1 rounded-lg bg-gray-50 px-4 pb-2 pt-2 max-w-md'>
        {/*  ...................................................................................*/}
        {/*   Owner */}
        {/*  ...................................................................................*/}
        <div className='mt-2'>
          <label className='text-xs mb-1 mt-5' htmlFor='ow_owner'>
            Owner
          </label>
          <div className='relative'>
            <MyInput
              overrideClass='w-72 '
              id='ow_owner'
              type='text'
              name='ow_owner'
              value={ow_owner}
              onChange={e => setow_owner(e.target.value.replace(/\s+/g, ''))}
            />
          </div>
        </div>
        {/*   Errors */}
        <div id='fedid-error' aria-live='polite' aria-atomic='true'>
          {formState.errors?.ow_owner &&
            formState.errors.ow_owner.map((error: string) => (
              <p className='mt-2 text-xs  text-red-500' key={error}>
                {error}
              </p>
            ))}
        </div>
        {/*  ...................................................................................*/}
        {/*   Update MyButton */}
        {/*  ...................................................................................*/}
        <UpdateMyButton />
        {/*  ...................................................................................*/}
        {/*   Error Messages */}
        {/*  ...................................................................................*/}
        <div className='flex h-8 items-end space-x-1' aria-live='polite' aria-atomic='true'>
          {formState.message && (
            <>
              <ExclamationCircleIcon className='h-5 w-5 text-red-500' />
              <p className='text-xs  text-red-500'>{formState.message}</p>
            </>
          )}
        </div>
        {/*  ...................................................................................*/}
      </div>
    </form>
  )
}
