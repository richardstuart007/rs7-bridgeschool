'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Form — the question detail add/edit form (client). Drives useActionState(Action), manages
//    the owner / subject / reference selects and the question text fields, and calls onSuccess()
//    once the action reports databaseUpdated (when shouldCloseOnUpdate).
//
//    Parameters:
//      questionRecord      — the question row being edited (undefined for add)
//      selected_owner /
//        selected_subject  — pre-selected owner / subject for a new question
//      onSuccess           — called after a successful update (used to close the popup)
//      shouldCloseOnUpdate — defaults to true
//
//  2) NOTES
//    A `useCallback`-wrapped helper stays an arrow (can't become a hoisted declaration).
//
//  3) CHANGE HISTORY
//    2026-12-19 — Reference dropdown starts blank (includeBlank) until the editor picks one;
//                 a reference is now required (checked in form-validate)
//    2026-12-19 — fetch_OwnerSubject called with (owner, subject, caller) — the caller was
//                 passed first, so a new question's subject was never found and its
//                 Reference list was always empty
//    2026-12-19 — no longer stuck on "Loading...." when opened without an owner/subject; the
//                 Owner/Subject dropdowns are shown instead
//==============================================================================================

import { useState, useActionState, useEffect, useCallback } from 'react'
import { ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { MyButton } from 'rs7-shared/MyButton'
import { useFormStatus } from 'react-dom'
import { Action } from '@/src/ui/admin/questions/detail/form-action'
import type { table_Questions } from '@/src/lib/tables/definitions'
import MySelectTable from 'rs7-shared/MySelectTable'
import { MyInput } from 'rs7-shared/MyInput'
import { MyTextarea } from 'rs7-shared/MyTextarea'
import { fetch_OwnerSubject } from '@/src/lib/tables/tableSpecific/fetch_OwnerSubject'

interface FormProps {
  questionRecord: table_Questions | undefined
  selected_owner?: string | undefined
  selected_subject?: string | undefined
  onSuccess: () => void
  shouldCloseOnUpdate?: boolean
}

export default function Form({
  questionRecord,
  selected_owner,
  selected_subject,
  onSuccess,
  shouldCloseOnUpdate = true
}: FormProps) {
  const functionName = 'Form_Questions'
  const initialState = { message: null, errors: {}, databaseUpdated: false }
  const [formState, formAction] = useActionState(Action, initialState)
  //
  //  State and Initial values
  //
  const qq_qqid = questionRecord?.qq_qqid || 0
  const qq_seq = questionRecord?.qq_seq || 0
  const [qq_owner, setqq_owner] = useState<string | number>(
    questionRecord?.qq_owner || selected_owner || ''
  )
  const [qq_subject, setqq_subject] = useState<string | number>(
    questionRecord?.qq_subject || selected_subject || ''
  )
  //
  //  Entered Values
  //
  const [qq_sbid, setqq_sbid] = useState(questionRecord?.qq_sbid || 0)
  const [qq_detail, setqq_detail] = useState(questionRecord?.qq_detail || '')
  const [qq_help, setqq_help] = useState(questionRecord?.qq_help || '')
  //
  //  No reference yet ('' — the dropdown's blank entry) until the editor picks one
  //
  const [qq_rfid, setqq_rfid] = useState<string | number>(questionRecord?.qq_rfid || '')

  const [loading, setLoading] = useState(true)
  //-------------------------------------------------------------------------
  //  Get the subject
  //-------------------------------------------------------------------------
  const getSubject = useCallback(async () => {
    //
    //  Owner/subject not chosen yet — stop loading so their dropdowns are shown
    //
    if (qq_owner === '' || qq_subject === '') {
      setLoading(false)
      return
    }

    try {
      const row = await fetch_OwnerSubject(String(qq_owner), String(qq_subject), functionName)
      if (row) {
        const { sb_sbid } = row
        setqq_sbid(sb_sbid)
      }
    } catch (error) {
      console.error('Error fetching subject:', error)
    } finally {
      setLoading(false)
    }
  }, [qq_owner, qq_subject])

  useEffect(() => {
    getSubject()
  }, [getSubject])
  //-------------------------------------------------------------------------
  //  Update MyButton
  //-------------------------------------------------------------------------
  function UpdateMyButton() {
    //
    //  Display the button
    //
    const { pending } = useFormStatus()
    return (
      <div className='pt-2'>
        <MyButton overrideClass='mt-2 w-72  px-4 justify-center' aria-disabled={pending}>
          {qq_qqid === 0 ? 'Create' : 'Update'}
        </MyButton>
      </div>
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
  //----------------------------------------------------------------------------------------------
  // Loading ?
  //----------------------------------------------------------------------------------------------
  if (loading) return <p className='text-xs'>Loading....</p>
  //----------------------------------------------------------------------------------------------
  // Data loaded
  //----------------------------------------------------------------------------------------------
  return (
    <form action={formAction} className='space-y-3 '>
      <div className='flex-1 rounded-lg bg-gray-50 px-4 pb-2 pt-2 max-w-md'>
        {/*  ...................................................................................*/}
        {/*  Title */}
        {/*  ...................................................................................*/}
        <div className='pt-2 block text-xl font-semibold text-green-500'>Details</div>
        {/*  ...................................................................................*/}
        {/*  ID  */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          {qq_qqid !== 0 && (
            <label className='text-xs block   text-gray-900' htmlFor='qq_qqid'>
              ID: {qq_qqid}
            </label>
          )}
          <MyInput id='qq_qqid' type='hidden' name='qq_qqid' value={qq_qqid} />
        </div>
        {/*  ...................................................................................*/}
        {/*   Owner */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          {qq_qqid === 0 && !selected_owner ? (
            <MySelectTable
              selectedOption={qq_owner}
              setSelectedOption={setqq_owner}
              name='qq_owner'
              label='Owner'
              table='tow_owner'
              optionLabel='ow_owner'
              optionValue='ow_owner'
              overrideClass_Dropdown='w-72'
              includeBlank={false}
            />
          ) : (
            /* -----------------Edit ------------------*/
            <>
              <div className='mt-2'>
                <label
                  className='text-xs font-semibold mb-1block   text-gray-900'
                  htmlFor='qq_owner'
                >
                  Owner
                </label>
                <>
                  <span className='block w-72  px-4 py-2 rounded-md bg-gray-200 border-none  text-xs '>
                    {qq_owner}
                  </span>
                  <MyInput id='qq_owner' type='hidden' name='qq_owner' value={qq_owner} />
                </>
              </div>
            </>
          )}
        </div>
        {/*  ...................................................................................*/}
        {/*   Owner Subject */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          {qq_qqid === 0 && !selected_subject && qq_owner ? (
            <MySelectTable
              selectedOption={qq_subject}
              setSelectedOption={setqq_subject}
              name='qq_subject'
              label='Subject'
              table='tsb_subject'
              whereColumnValuePairs={[{ column: 'sb_owner', value: qq_owner }]}
              optionLabel='sb_subject'
              optionValue='sb_subject'
              overrideClass_Dropdown='w-72'
              includeBlank={false}
            />
          ) : (
            /* -----------------Edit ------------------*/
            <>
              <div className='mt-2'>
                <label
                  className='text-xs font-semibold mb-1 pt-2 block   text-gray-900'
                  htmlFor='qq_subject'
                >
                  Subject
                </label>
                <>
                  <span className='block  w-72  px-4 py-2 rounded-md bg-gray-200 border-none text-xs '>
                    {qq_subject}
                  </span>
                  <MyInput id='qq_subject' type='hidden' name='qq_subject' value={qq_subject} />
                </>
              </div>
            </>
          )}
        </div>
        {/*  ...................................................................................*/}
        {/*  Seq  */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          {qq_seq !== 0 && (
            <>
              <label
                className='text-xs font-semibold mb-1 pt-2 block   text-gray-900'
                htmlFor='qq_qqid'
              >
                Seq
              </label>
              <span className='block  w-72  px-4 py-2 rounded-md bg-gray-200 border-none text-xs '>
                {qq_seq}
              </span>
            </>
          )}
          <MyInput id='qq_seq' type='hidden' name='qq_seq' value={qq_seq} />
        </div>
        {/*  ...................................................................................*/}
        {/*  Description */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          <label
            className='text-xs font-semibold mb-1 pt-2 block   text-gray-900'
            htmlFor='qq_detail'
          >
            Question
          </label>
          <div className='relative'>
            <MyTextarea
              overrideClass='w-96  px-4 pt-2 rounded-md border border-blue-500 text-xs  '
              id='qq_detail'
              rows={4}
              name='qq_detail'
              value={qq_detail}
              onChange={e => setqq_detail(e.target.value)}
            />
          </div>
        </div>
        <div id='error-qq_detail' aria-live='polite' aria-atomic='true'>
          {formState.errors?.qq_detail &&
            formState.errors.qq_detail.map((error: string) => (
              <p className='pt-2 text-xs  text-red-500' key={error}>
                {error}
              </p>
            ))}
        </div>
        {/*  ...................................................................................*/}
        {/*  rfid */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          <MySelectTable
            overrideClass_Label='font-semibold pt-2'
            selectedOption={qq_rfid}
            setSelectedOption={setqq_rfid}
            searchEnabled={true}
            name='qq_rfid'
            label='Reference'
            table='trf_reference'
            whereColumnValuePairs={[{ column: 'rf_sbid', value: qq_sbid }]}
            optionLabel='rf_desc'
            optionValue='rf_rfid'
            overrideClass_Dropdown='w-96'
            includeBlank={true}
          />
          <MyInput id='qq_rfid' type='hidden' name='qq_rfid' value={qq_rfid} />
        </div>

        <div id='error-qq_rfid' aria-live='polite' aria-atomic='true'>
          {formState.errors?.qq_rfid &&
            formState.errors.qq_rfid.map((error: string) => (
              <p className='pt-2 text-xs  text-red-500' key={error}>
                {error}
              </p>
            ))}
        </div>
        {/*  ...................................................................................*/}
        {/*  Help  */}
        {/*  ...................................................................................*/}
        <div className='pt-2'>
          <label
            className='text-xs font-semibold mb-1 pt-2 block   text-gray-900'
            htmlFor='qq_help'
          >
            Help
          </label>
          <div className='relative'>
            <MyTextarea
              overrideClass='w-96  px-4 pt-2 rounded-md border border-blue-500 text-xs  '
              id='qq_help'
              rows={4}
              name='qq_help'
              value={qq_help}
              onChange={e => setqq_help(e.target.value)}
            />
          </div>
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
