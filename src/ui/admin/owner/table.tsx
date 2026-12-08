'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tow_owner (owners). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup from '@/src/ui/admin/owner/formPopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Owner } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { table_check } from 'rs7-shared/table_check'
import { table_delete } from 'rs7-shared/table_delete'
import { MyButton } from 'rs7-shared/MyButton'
import { MyInput } from 'rs7-shared/MyInput'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface TableProps {
  initialRows?: table_Owner[]
  initialTotalPages?: number
}
export default function Table({ initialRows, initialTotalPages }: TableProps = {}) {
  const functionName = 'Table_Owner'
  //
  //  Selection
  //
  const [owner, setowner] = useState('')
  const [currentPage, setcurrentPage] = useState(1)

  const [data, setdata] = useState<table_Owner[]>(initialRows ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)
  const [isModelOpenAdd, setIsModelOpenAdd] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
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
  }, [currentPage, shouldFetchData, owner])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [{ column: 'ow_owner', value: owner, operator: 'LIKE' }]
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
      const table = 'tow_owner'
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
        orderBy: 'ow_owner',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setdata(dataResult.data)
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
  //  Close Modal Add
  //----------------------------------------------------------------------------------------------
  function handleModalCloseAdd() {
    setTimeout(() => setIsModelOpenAdd(false), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Delete
  //----------------------------------------------------------------------------------------------
  function handleDeleteClick(owner: table_Owner) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${owner.ow_owid}) ?`,
      onConfirm: async () => {
        //
        // Check a list of tables if owner changes
        //
        const tableColumnValuePairs = [
          {
            table: 'tsb_subject',
            whereColumnValuePairs: [{ column: 'sb_owner', value: owner.ow_owner }]
          },
          {
            table: 'tuo_usersowner',
            whereColumnValuePairs: [{ column: 'uo_owner', value: owner.ow_owner }]
          }
        ]
        const exists = await table_check(tableColumnValuePairs)
        if (!exists.ok || exists.data.found) {
          setMessage(exists.ok ? exists.data.message : (exists.error ?? 'Check failed'))
          setConfirmDialog({ ...confirmDialog, isOpen: false })

          // Automatically clear the message after some seconds
          setTimeout(() => {
            setMessage(null)
          }, 5000)
          return
        }
        //
        // Call the server function to delete
        //
        const Params = {
          caller: functionName,
          table: 'tow_owner',
          whereColumnValuePairs: [{ column: 'ow_owid', value: owner.ow_owid }]
        }
        await table_delete(Params)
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
      {/** Display Label                                                        */}
      {/** -------------------------------------------------------------------- */}
      <div className='py-1 flex flex-row'>
        <MyButton
          onClick={() => setIsModelOpenAdd(true)}
          overrideClass='h-6 py-1  bg-green-500  hover:bg-green-600'
        >
          Add
        </MyButton>
        <p className='text-purple-600 pl-3'>Owner</p>
      </div>
      {/** -------------------------------------------------------------------- */}
      {/** TABLE                                                                */}
      {/** -------------------------------------------------------------------- */}
      <div className='mt-4 bg-gray-50 rounded-lg shadow-md max-w-full'>
        <div className='overflow-x-auto overflow-y-auto max-h-[70vh]'>
        <table className='min-w-full text-gray-900 table-auto'>
          <thead className='sticky top-0 z-10 bg-gray-50 text-left font-normal text-xs'>
            {/* --------------------------------------------------------------------- */}
            {/** HEADINGS                                                                */}
            {/** -------------------------------------------------------------------- */}
            <tr>
              <th scope='col' className='text-xs px-2 py-2 font-normal text-left'>
                Owner
              </th>
              <th scope='col' className='text-xs px-2 py-2 font-normal text-left'>
                ID
              </th>
              <th scope='col' className='text-xs px-2 py-2 font-normal text-left'>
                Delete
              </th>
            </tr>
            {/* ---------------------------------------------------------------------------------- */}
            {/* DROPDOWN & SEARCHES             */}
            {/* ---------------------------------------------------------------------------------- */}
            <tr className=' align-bottom'>
              {/* ................................................... */}
              {/* Name                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  Owner
                </label>
                <MyInput
                  id='owner'
                  name='owner'
                  overrideClass={`w-60 text-xxs md:h-6`}
                  type='text'
                  value={owner}
                  onChange={e => {
                    const value = e.target.value
                    setowner(value)
                  }}
                />
              </th>
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white'>
            {data?.map(row => (
              <tr key={row.ow_owid} className='w-full'>
                <td className='text-xxs px-2 py-1 '>{row.ow_owner}</td>
                <td className='text-xxs px-2 py-1 '>{row.ow_owid}</td>
                <td className='text-xxs px-2 py-1 '>
                  <MyButton
                    onClick={() => handleDeleteClick(row)}
                    overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-red-500 hover:bg-red-600'
                  >
                    Delete
                  </MyButton>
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

      {/* Add Modal */}
      {isModelOpenAdd && <FormPopup isOpen={isModelOpenAdd} onClose={handleModalCloseAdd} />}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />

      {/* Error message */}
      <div className='mt-2'>{message && <div className='text-red-600 mb-4'>{message}</div>}</div>
    </>
  )
}
