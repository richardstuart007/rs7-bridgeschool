'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tus_users (users). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//==============================================================================================

import { useState, useEffect } from 'react'
import UserEditPopup from '@/src/ui/dashboard/users/formPopup'
import PwdEditPopup from '@/src/ui/admin/users/pwdedit/formPopup'
import UserownertablePopup from '@/src/ui/admin/usersowner/tablePopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Users } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter } from 'rs7-shared/structures'
import { table_delete } from 'rs7-shared/table_delete'
import { MyButton } from 'rs7-shared/MyButton'
import MyPagination from 'rs7-shared/MyPagination'
import { MyInput } from 'rs7-shared/MyInput'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface TableProps {
  initialRows?: table_Users[]
  initialTotalPages?: number
}
export default function Table({ initialRows, initialTotalPages }: TableProps = {}) {
  const functionName = 'Table_Users'
  //
  //  Selection
  //
  const [name, setname] = useState('')
  const [email, setemail] = useState('')
  const [fedid, setfedid] = useState('')
  const [provider, setprovider] = useState('')
  const [admin, setadmin] = useState('')
  const [country, setcountry] = useState<number | string>('')
  const [currentPage, setcurrentPage] = useState(1)

  const [users, setUsers] = useState<table_Users[]>(initialRows ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)

  const [isModalOpen, setisModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<table_Users | null>(null)
  const [selectedPwd, setSelectedPwd] = useState<table_Users | null>(null)
  const [selectedUsersowner, setSelectedUsersowner] = useState<table_Users | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogInt>({
    isOpen: false,
    title: '',
    subTitle: '',
    onConfirm: () => {}
  })
  //......................................................................................
  // Effects
  //......................................................................................
  //
  // Reset currentPage to 1 when fetching new data
  //
  useEffect(() => {
    if (shouldFetchData) setcurrentPage(1)
  }, [shouldFetchData])
  //
  // Adjust currentPage if it exceeds totalPages
  //
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setcurrentPage(totalPages)
    }
  }, [currentPage, totalPages])
  //
  // Change of current page or should fetch data
  //
  useEffect(() => {
    fetchdata()
    setShouldFetchData(false)
  }, [currentPage, shouldFetchData, name, email, fedid, admin, provider, country])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'us_name', value: name, operator: 'LIKE' },
      { column: 'us_email', value: email, operator: 'LIKE' },
      { column: 'us_fedid', value: fedid, operator: 'LIKE' },
      { column: 'us_admin', value: admin, operator: '=' },
      { column: 'us_provider', value: provider, operator: 'LIKE' },
      { column: 'us_fedcountry', value: country, operator: 'LIKE' }
    ]
    //
    // Filter out any entries where `value` is not defined or empty
    //
    const filters = filtersToUpdate.filter(filter => filter.value)
    //
    //  Continue to get data
    //
    try {
      //
      //  Table
      //
      const table = 'tus_users'
      //
      // Calculate the offset for pagination
      //
      const offset = (currentPage - 1) * ROWS_PER_PAGE
      //
      //  Get data
      //
      const dataResult = await fetchFiltered({
        caller: functionName,
        table,
        filters,
        orderBy: 'us_name',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setUsers(dataResult.data)
      //
      //  Total number of pages
      //
      const totalPagesResult = await fetchTotalPages({
        caller: functionName,
        table,
        filters,
        items_per_page: ROWS_PER_PAGE,
        skipCache: true
      })
      if (!totalPagesResult.ok) throw new Error(totalPagesResult.error ?? 'fetchTotalPages failed')
      setTotalPages(totalPagesResult.data)
      //
      //  Errors
      //
    } catch (error) {
      console.error('Error fetching trf_reference:', error)
    }
  }
  //----------------------------------------------------------------------------------------------
  //  Edit User
  //----------------------------------------------------------------------------------------------
  function handleEditClick(user: table_Users) {
    setSelectedUser(user)
    setisModalOpen(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Usersowner
  //----------------------------------------------------------------------------------------------
  function handleUsersownerClick(user: table_Users) {
    setSelectedUsersowner(user)
    setisModalOpen(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Password User
  //----------------------------------------------------------------------------------------------
  function handlePwdClick(user: table_Users) {
    setSelectedPwd(user)
    setisModalOpen(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Close Modal
  //----------------------------------------------------------------------------------------------
  function handleCloseModal() {
    setTimeout(() => setisModalOpen(false), 0)
    setSelectedUser(null)
    setSelectedPwd(null)
    setSelectedUsersowner(null)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Delete
  //----------------------------------------------------------------------------------------------
  function handleDeleteClick(user: table_Users) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${user.us_usid}) : ${user.us_name}?`,
      onConfirm: async () => {
        //
        //  User ID
        //
        const uid = user.us_usid
        //
        // Call the server function to delete
        //
        await table_delete({
          caller: functionName,
          table: 'ths_history',
          whereColumnValuePairs: [{ column: 'hs_usid', value: uid }]
        })
        await table_delete({
          caller: functionName,
          table: 'tss_sessions',
          whereColumnValuePairs: [{ column: 'ss_usid', value: uid }]
        })
        await table_delete({
          caller: functionName,
          table: 'tuo_usersowner',
          whereColumnValuePairs: [{ column: 'uo_usid', value: uid }]
        })
        await table_delete({
          caller: functionName,
          table: 'tup_userspwd',
          whereColumnValuePairs: [{ column: 'up_usid', value: uid }]
        })
        await table_delete({
          caller: functionName,
          table: 'tus_users',
          whereColumnValuePairs: [{ column: 'us_usid', value: uid }]
        })
        await table_delete({
          caller: functionName,
          table: 'tuf_friends',
          whereColumnValuePairs: [{ column: 'uf_usid', value: uid }]
        })
        //
        //  Reload the page
        //
        setTimeout(() => setShouldFetchData(true), 0)
        //
        //  Reset dialog
        //
        setConfirmDialog({ ...confirmDialog, isOpen: false })
      }
    })
  }
  //----------------------------------------------------------------------------------------------
  // Data loaded
  //----------------------------------------------------------------------------------------------
  return (
    <>
      {/** -------------------------------------------------------------------- */}
      {/** TABLE                                                                */}
      {/** -------------------------------------------------------------------- */}
      <div className='mt-4 bg-gray-50 rounded-lg shadow-md max-w-full'>
        <div className='overflow-x-auto overflow-y-auto max-h-[70vh]'>
        <table className='min-w-full text-gray-900 table-auto'>
          <thead className='sticky top-0 z-10 bg-gray-50 text-left font-normal '>
            {/* --------------------------------------------------------------------- */}
            {/** HEADINGS                                                                */}
            {/** -------------------------------------------------------------------- */}
            <tr>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Id
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Name
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Email
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Federation ID
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Admin
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Fed Country
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Provider
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Edit
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Owners
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Pwd
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Delete
              </th>
            </tr>
            {/* ---------------------------------------------------------------------------------- */}
            {/* DROPDOWN & SEARCHES             */}
            {/* ---------------------------------------------------------------------------------- */}
            <tr className=' align-bottom'>
              {/* ................................................... */}
              {/* sbid                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'></th>
              {/* ................................................... */}
              {/* Name                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  Name
                </label>
                <MyInput
                  id='name'
                  name='name'
                  overrideClass={`w-60 text-xxs md:h-6`}
                  type='text'
                  value={name}
                  onChange={e => {
                    const value = e.target.value
                    setname(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* Email                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  Email
                </label>
                <MyInput
                  id='email'
                  name='email'
                  overrideClass={`w-60 text-xxs md:h-6`}
                  type='text'
                  value={email}
                  onChange={e => {
                    const value = e.target.value
                    setemail(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* fedid                                         */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  Fed id
                </label>
                <MyInput
                  id='fedid'
                  name='fedid'
                  overrideClass={`w-24 text-xxs md:h-6`}
                  type='text'
                  value={fedid}
                  onChange={e => {
                    const value = e.target.value
                    setfedid(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* admin                                         */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 text-center'>
                <label htmlFor='ref' className='sr-only'>
                  Admin
                </label>
                <MyInput
                  id='admin'
                  name='admin'
                  overrideClass={`w-8 text-xxs md:h-6`}
                  maxLength={1}
                  type='text'
                  value={admin}
                  onChange={e => {
                    const value = e.target.value.toUpperCase()
                    if (value === '' || value === 'Y') {
                      setadmin(value)
                    }
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* country                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <div className={`text-center`}>
                  <label htmlFor='desc' className='sr-only'>
                    Country
                  </label>
                  <MyInput
                    id='country'
                    name='country'
                    overrideClass={`w-24 text-xxs md:h-6`}
                    type='text'
                    value={country}
                    onChange={e => {
                      const value = e.target.value
                      setcountry(value)
                    }}
                  />
                </div>
              </th>
              {/* ................................................... */}
              {/* provider                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  provider
                </label>
                <MyInput
                  id='provider'
                  name='provider'
                  overrideClass={`w-24 text-xxs md:h-6`}
                  type='text'
                  value={provider}
                  onChange={e => {
                    const value = e.target.value
                    setprovider(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* Other                                      */}
              {/* ................................................... */}

              <th scope='col' className='text-xs  px-2'></th>
              <th scope='col' className='text-xs  px-2'></th>
              <th scope='col' className='text-xs  px-2'></th>
              <th scope='col' className='text-xs  px-2'></th>
              {/* ................................................... */}
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white '>
            {users?.map(user => (
              <tr key={user.us_usid} className='w-full'>
                <td className='text-xxs px-2 py-1 '>{user.us_usid}</td>
                <td className='text-xxs px-2 py-1 '>{user.us_name}</td>
                <td className='text-xxs px-2 py-1 '>{user.us_email}</td>
                <td className='text-xxs px-2 py-1 '>{user.us_fedid}</td>
                <td className='text-xxs px-2 py-1  text-center'>{user.us_admin ? 'Y' : ''}</td>
                <td className='text-xxs px-2 py-1  text-center'>{user.us_fedcountry}</td>
                <td className='text-xxs px-2 py-1 '>{user.us_provider}</td>
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    <MyButton
                      onClick={() => handleEditClick(user)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-blue-500 hover:bg-blue-600'
                    >
                      Edit
                    </MyButton>
                  </div>
                </td>
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    <MyButton
                      onClick={() => handleUsersownerClick(user)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-green-500 hover:bg-green-600'
                    >
                      Owners
                    </MyButton>
                  </div>
                </td>
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    {user.us_provider === 'email' && (
                      <MyButton
                        onClick={() => handlePwdClick(user)}
                        overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-yellow-500 hover:bg-yellow-600'
                      >
                        Pwd
                      </MyButton>
                    )}
                  </div>
                </td>
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    <MyButton
                      onClick={() => handleDeleteClick(user)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-red-500 hover:bg-red-600'
                    >
                      Delete
                    </MyButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* ---------------------------------------------------------------------------------- */}
      {/* MyPagination                */}
      {/* ---------------------------------------------------------------------------------- */}
      <div className='mt-5 flex w-full justify-center'>
        <MyPagination
          totalPages={totalPages}
          statecurrentPage={currentPage}
          setStateCurrentPage={setcurrentPage}
        />
      </div>
      {/* ---------------------------------------------------------------------------------- */}
      {/* Maintenance functions              */}
      {/* ---------------------------------------------------------------------------------- */}

      {/* User Edit Modal */}
      {selectedUser && (
        <UserEditPopup uid={selectedUser.us_usid} isOpen={isModalOpen} onClose={handleCloseModal} />
      )}

      {/* User Usersowner Modal */}
      {selectedUsersowner && (
        <UserownertablePopup
          uid={selectedUsersowner.us_usid}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
        />
      )}

      {/* Password Edit Modal */}
      {selectedPwd && (
        <PwdEditPopup userRecord={selectedPwd} isOpen={isModalOpen} onClose={handleCloseModal} />
      )}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />
    </>
  )
}
