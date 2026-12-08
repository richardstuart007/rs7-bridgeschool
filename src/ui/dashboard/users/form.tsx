'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Form — the dashboard "my profile" form (client). Loads the user + owner rows for the
//    current usid, drives useActionState(action) over name / fed id / country / max questions /
//    skip-correct, and (for admins) owner.
//
//    Parameters:
//      admin_uid       — admin override for whose profile to edit
//      initialUsid     — the user id being edited
//      initialUserData — the pre-fetched tus_users row
//      initialOwner    — the pre-fetched owner
//      isGuest         — defaults to false; guests get a read-only / limited form
//==============================================================================================

import { useState, useEffect, useActionState } from 'react'
import { ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { MyButton } from 'rs7-shared/MyButton'
import { useFormStatus } from 'react-dom'
import { action } from '@/src/ui/dashboard/users/action'
import { notFound } from 'next/navigation'
import MySelect from 'rs7-shared/MySelect'
import MySelectTable from 'rs7-shared/MySelectTable'
import { COUNTRIES } from '@/src/root/constants/constants_Countries'
import { useUserContext } from '@/src/context/UserContext'
import { table_fetch, table_fetch_Props } from 'rs7-shared/table_fetch'
import { table_Users } from '@/src/lib/tables/definitions'
import { MyInput } from 'rs7-shared/MyInput'
import { MyToggle } from 'rs7-shared/MyToggle'
import MainWrapper from '@/src/ui/dashboard/friends/mainWrapper'

interface Props {
  admin_uid?: number
  initialUsid?: number
  initialUserData?: table_Users
  initialOwner?: string
  isGuest?: boolean
}

export default function Form({ admin_uid, initialUsid, initialUserData, initialOwner, isGuest = false }: Props) {
  const functionName = 'Form_User'
  //
  //  User context
  //
  const { sessionContext } = useUserContext()
  //
  // Define the StateSession type
  //
  type actionState = {
    errors?: {
      us_usid?: string[]
      us_name?: string[]
      us_fedid?: string[]
      us_fedcountry?: string[]
      us_maxquestions?: string[]
      us_skipcorrect?: string[]
      us_admin?: string[]
    }
    message?: string | null
    databaseUpdated?: boolean
  }
  //
  // Initialize the form state with default empty errors object
  //
  const initialState: actionState = {
    errors: {},
    message: null,
    databaseUpdated: false
  }
  const [formState, formAction] = useActionState(action, initialState)
  //
  //  User State
  //
  const [us_name, setus_name] = useState(admin_uid ? '' : (initialUserData?.us_name ?? ''))
  const [us_fedid, setus_fedid] = useState(admin_uid ? '' : (initialUserData?.us_fedid ?? ''))
  const [us_fedcountry, setus_fedcountry] = useState<string | number>(
    admin_uid ? '' : (initialUserData?.us_fedcountry ?? '')
  )
  const [us_usid, setus_usid] = useState(admin_uid ? 0 : (initialUsid ?? 0))
  const [us_email, setus_email] = useState(admin_uid ? '' : (initialUserData?.us_email ?? ''))
  const [us_maxquestions, setus_maxquestions] = useState<number>(
    admin_uid ? 0 : (initialUserData?.us_maxquestions ?? 0)
  )
  const [us_skipcorrect, setus_skipcorrect] = useState<boolean>(
    admin_uid ? false : (initialUserData?.us_skipcorrect ?? false)
  )
  const [us_admin, setus_admin] = useState<boolean>(
    admin_uid ? false : (initialUserData?.us_admin ?? false)
  )
  const [formattedCountries] = useState<{ value: string; label: string }[]>(
    () => COUNTRIES.map(({ code, label }) => ({ value: code, label }))
  )
  const [ow_owner, setow_owner] = useState<string | number>(
    admin_uid ? '' : (initialOwner ?? '')
  )
  const [shouldFetchData, setShouldFetchData] = useState(false)
  const [loading, setLoading] = useState(!!admin_uid || !initialUserData)
  const [isFriendsPopupOpen, setIsFriendsPopupOpen] = useState(false)

  //-------------------------------------------------------------------------
  // Force refetch of data
  //-------------------------------------------------------------------------
  useEffect(() => {
    if (formState.databaseUpdated) {
      formState.databaseUpdated = false
      setShouldFetchData(true)
    }
  }, [formState.databaseUpdated])
  //......................................................................................
  //  Get the UID
  //......................................................................................
  useEffect(() => {
    //
    //  Admin is passed from the table maintenance
    //
    if (admin_uid) {
      setus_usid(admin_uid)
      setShouldFetchData(true)
    } else if (!initialUserData) {
      //
      //  No server data — fall back to context
      //
      if (sessionContext?.cx_usid) {
        const cx_usid = sessionContext.cx_usid
        setus_usid(cx_usid)
        setShouldFetchData(true)
      }
    }
  }, [sessionContext, admin_uid])
  //......................................................................................
  //  Get user info
  //......................................................................................
  useEffect(() => {
    if (shouldFetchData && us_usid !== 0) {
      fetchdata()
      setShouldFetchData(false)
    }
  }, [shouldFetchData, us_usid])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    //  No uid yet?
    //
    if (us_usid === 0) return

    try {
      //---------------------------------
      //  Get User Info
      //---------------------------------
      const result = await table_fetch({
        caller: functionName,
        table: 'tus_users',
        whereColumnValuePairs: [{ column: 'us_usid', value: us_usid }]
      } as table_fetch_Props)
      if (!result.ok) throw new Error(result.error ?? 'table_fetch failed')
      const rows = result.data
      const data = rows[0]
      if (!data) notFound()
      //
      // Set initial state with fetched data
      //
      setus_name(data.us_name)
      setus_fedid(data.us_fedid)
      setus_fedcountry(data.us_fedcountry)
      setus_email(data.us_email)
      setus_maxquestions(data.us_maxquestions)
      setus_skipcorrect(data.us_skipcorrect)
      setus_admin(data.us_admin)
      //---------------------------------
      //  Get Usersowner
      //---------------------------------
      const result_usersowner = await table_fetch({
        caller: functionName,
        table: 'tuo_usersowner',
        whereColumnValuePairs: [{ column: 'uo_usid', value: us_usid }]
      } as table_fetch_Props)
      if (!result_usersowner.ok) throw new Error(result_usersowner.error ?? 'table_fetch failed')
      const rows_usersowner = result_usersowner.data
      const data_usersowner = rows_usersowner[0]
      //
      // Set initial state with fetched data
      //
      setow_owner(data_usersowner.uo_owner)

      //---------------------------------
      //  Data can be displayed
      //---------------------------------
      setLoading(false)
      //
      //  Errors
      //
    } catch (error) {
      console.error('An error occurred while fetching data:', error)
    }
  }
  //-------------------------------------------------------------------------
  //  Update MyButton
  //-------------------------------------------------------------------------
  function UpdateMyButton() {
    const { pending } = useFormStatus()
    return (
      <MyButton overrideClass='mt-4 w-72  px-4 flex justify-center' aria-disabled={pending}>
        Update
      </MyButton>
    )
  }
  //----------------------------------------------------------------------------------------------
  // Loading ?
  //----------------------------------------------------------------------------------------------
  if (loading) return <p className='text-xs'>Loading....</p>
  //----------------------------------------------------------------------------------------------
  // Data loaded
  //----------------------------------------------------------------------------------------------
  return (
    <>
      <form action={formAction} className='space-y-3 '>
        <div className='flex-1 rounded-lg bg-gray-50 px-4 pb-2 pt-2 max-w-md'>
          {/*  ...................................................................................*/}
          {/*  User ID  */}
          {/*  ...................................................................................*/}
          <div>
            <label className='mb-3 mt-5 block text-xs font-medium text-gray-900' htmlFor='us_usid'>
              ID:{us_usid} Email:{us_email}
            </label>
            <div className='relative'>
              <MyInput id='us_usid' type='hidden' name='us_usid' value={us_usid} />
            </div>
          </div>
          {/*  ...................................................................................*/}
          {/*  Name */}
          {/*  ...................................................................................*/}
          <div>
            <label className='mb-3 mt-5 block text-xs font-medium text-gray-900' htmlFor='us_name'>
              Name
            </label>
            <div className='relative'>
              <MyInput
                overrideClass='w-72  px-4 rounded-md border border-blue-500 py-[9px] text-sm '
                id='us_name'
                type='text'
                name='us_name'
                autoComplete='name'
                value={us_name}
                onChange={e => setus_name(e.target.value)}
              />
            </div>
          </div>
          <div id='name-error' aria-live='polite' aria-atomic='true'>
            {formState.errors?.us_name &&
              formState.errors.us_name.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>
                  {error}
                </p>
              ))}
          </div>
          {/*  ...................................................................................*/}
          {/*  FEDCOUNTRY  */}
          {/*  ...................................................................................*/}
          <div className='mt-4'>
            <MySelect
              id='us_fedcountry'
              name='us_fedcountry'
              label={`Bridge Federation Country (${us_fedcountry})`}
              searchEnabled={true}
              options={formattedCountries}
              value={us_fedcountry}
              onChange={e => setus_fedcountry(e.target.value)}
              overrideClass='w-72'
              includeBlank={false}
            />
          </div>
          {/*  ...................................................................................*/}
          {/*  FEDID  */}
          {/*  ...................................................................................*/}
          <div className='mt-4'>
            <label className='mb-3 mt-5 block text-xs font-medium text-gray-900' htmlFor='us_fedid'>
              Bridge Federation ID
            </label>
            <div className='relative'>
              <MyInput
                className='w-72  px-4 rounded-md border border-blue-500 py-[9px] text-sm '
                id='us_fedid'
                type='text'
                name='us_fedid'
                value={us_fedid}
                onChange={e => setus_fedid(e.target.value)}
              />
            </div>
          </div>
          <div id='fedid-error' aria-live='polite' aria-atomic='true'>
            {formState.errors?.us_fedid &&
              formState.errors.us_fedid.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>
                  {error}
                </p>
              ))}
          </div>
          {/*  ...................................................................................*/}
          {/*  MAX QUESTIONS  */}
          {/*  ...................................................................................*/}
          <div className='mt-4'>
            <label
              className='mb-3 mt-5 block text-xs font-medium text-gray-900'
              htmlFor='us_maxquestions'
            >
              Maximum Number of Questions
            </label>
            <div className='relative'>
              <MyInput
                overrideClass='w-72  px-4 rounded-md border border-blue-500 py-[9px] text-sm '
                id='us_maxquestions'
                type='number'
                name='us_maxquestions'
                value={us_maxquestions || ''}
                onChange={e => setus_maxquestions(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div id='us_maxquestions-error' aria-live='polite' aria-atomic='true'>
            {formState.errors?.us_maxquestions &&
              formState.errors.us_maxquestions.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>
                  {error}
                </p>
              ))}
          </div>
          {/*  ...................................................................................*/}
          {/*   Toggle - SKIP Correct */}
          {/*  ...................................................................................*/}
          <div className='mt-4 flex items-center justify-end w-72'>
            <div className='mr-auto block text-xs font-medium text-gray-900'>
              Skip correct questions
            </div>
            <MyToggle
              overrideClass=''
              inputName='us_skipcorrect'
              inputValue={us_skipcorrect}
              onChange={() => setus_skipcorrect(prev => !prev)}
            />
          </div>
          {/*  ...................................................................................*/}
          {/*   Owner */}
          {/*  ...................................................................................*/}
          <div className='mt-4'>
            {isGuest ? (
              <>
                <label className='mb-3 mt-5 block text-xs font-medium text-gray-900'>Owner</label>
                <MyInput type='hidden' name='ow_owner' value={ow_owner} />
                <p className='w-72 px-4 rounded-md border border-gray-300 bg-gray-100 py-[9px] text-sm text-gray-500'>
                  {ow_owner}
                </p>
              </>
            ) : (
              <MySelectTable
                label='Owner'
                selectedOption={ow_owner}
                setSelectedOption={setow_owner}
                searchEnabled={false}
                name='ow_owner'
                table='tow_owner'
                optionLabel='ow_owner'
                optionValue='ow_owner'
                overrideClass_Dropdown='w-72  px-4 rounded-md border border-blue-500 py-[9px] text-sm '
                includeBlank={false}
              />
            )}
          </div>
          {/*  ...................................................................................*/}
          {/*   Friends Button */}
          {/*  ...................................................................................*/}
          <div className='mt-4'>
            <MyButton
              overrideClass='w-40 px-4 py-2 rounded-md border border-green-500 bg-green-500 text-white hover:bg-green-600 text-xxs'
              onClick={e => {
                e.preventDefault()
                setIsFriendsPopupOpen(true)
              }}
            >
              Manage Friends
            </MyButton>
          </div>
          {/*  ...................................................................................*/}
          {/*   Toggle - Admin */}
          {/*  ...................................................................................*/}
          {admin_uid ? (
            <div className='mt-4 flex items-center justify-end w-72'>
              <div className='mr-auto block text-xs font-medium text-gray-900'>Admin</div>
              <MyToggle
                overrideClass=''
                inputName='us_admin'
                inputValue={us_admin}
                onChange={() => setus_admin(prev => !prev)}
              />
            </div>
          ) : (
            <MyInput type='hidden' name='us_admin' value={us_admin ? 'true' : 'false'} />
          )}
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
                <p className='text-sm text-red-500'>{formState.message}</p>
              </>
            )}
          </div>
          {/*  ...................................................................................*/}
        </div>
      </form>

      {/* Friends Popup */}
      <MainWrapper
        isOpen={isFriendsPopupOpen}
        onClose={() => setIsFriendsPopupOpen(false)}
        uid={admin_uid}
      />
    </>
  )
}
