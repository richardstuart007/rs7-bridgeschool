'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of twh_who (whos). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup from '@/src/ui/admin/who/formPopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Who } from '@/src/lib/tables/definitions'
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
  initialRows?: table_Who[]
  initialTotalPages?: number
}
export default function Table({ initialRows, initialTotalPages }: TableProps = {}) {
  const functionName = 'Table_Who'
  //
  //  Selection
  //
  const [who, setwho] = useState('')
  const [title, settitle] = useState('')
  //
  //  Data
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [row, setrow] = useState<table_Who[]>(initialRows ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)

  const [isModelOpenEdit, setIsModelOpenEdit] = useState(false)
  const [isModelOpenAdd, setIsModelOpenAdd] = useState(false)
  const [selectedRow, setSelectedRow] = useState<table_Who | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogInt>({
    isOpen: false,
    title: '',
    subTitle: '',
    onConfirm: () => {}
  })
  //
  // Change of current page or should fetch data
  //
  useEffect(() => {
    fetchdata()
    setShouldFetchData(false)
  }, [currentPage, shouldFetchData, who, title])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'wh_who', value: who, operator: 'LIKE' },
      { column: 'wh_title', value: title, operator: 'LIKE' }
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
      const table = 'twh_who'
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
        orderBy: 'wh_who',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setrow(dataResult.data)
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
      console.error('Error fetching data:', error)
    }
  }
  //----------------------------------------------------------------------------------------------
  //  Edit
  //----------------------------------------------------------------------------------------------
  function handleClickEdit(who: table_Who) {
    setSelectedRow(who)
    setIsModelOpenEdit(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Close Modal Edit
  //----------------------------------------------------------------------------------------------
  function handleModalCloseEdit() {
    setTimeout(() => setIsModelOpenEdit(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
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
  function handleDeleteClick(who: table_Who) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${who.wh_whid}) : ${who.wh_title}?`,
      onConfirm: async () => {
        //
        // Check a list of tables if who changes
        //
        const tableColumnValuePairs = [
          {
            table: 'trf_reference',
            whereColumnValuePairs: [{ column: 'rf_who', value: who.wh_who }]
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
          table: 'twh_who',
          whereColumnValuePairs: [{ column: 'wh_whid', value: who.wh_whid }]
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
        <p className='text-purple-600 pl-3'>Who</p>
      </div>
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
                Who
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Title
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                ID
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Edit
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Delete
              </th>
            </tr>
            {/* ---------------------------------------------------------------------------------- */}
            {/* DROPDOWN & SEARCHES             */}
            {/* ---------------------------------------------------------------------------------- */}
            <tr className=' align-bottom'>
              {/* ................................................... */}
              {/* who                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <label htmlFor='who' className='sr-only'>
                  Who
                </label>
                <MyInput
                  id='who'
                  name='who'
                  overrideClass={`w-60 text-xxs md:h-6`}
                  type='text'
                  value={who}
                  onChange={e => {
                    const value = e.target.value
                    setwho(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* Title                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <label htmlFor='title' className='sr-only'>
                  Title
                </label>
                <MyInput
                  id='title'
                  name='title'
                  overrideClass={`w-60 text-xxs md:h-6`}
                  type='text'
                  value={title}
                  onChange={e => {
                    const value = e.target.value
                    settitle(value)
                  }}
                />
              </th>
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white'>
            {row?.map(who => (
              <tr key={who.wh_whid} className='w-full'>
                <td className='text-xxs px-2 py-1  '>{who.wh_who}</td>
                <td className='text-xxs px-2 py-1  '>{who.wh_title}</td>
                <td className='text-xxs px-2 py-1  '>{who.wh_whid}</td>
                <td className='text-xxs px-2 py-1 '>
                  <MyButton
                    onClick={() => handleClickEdit(who)}
                    overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-blue-500 hover:bg-blue-600'
                  >
                    Edit
                  </MyButton>
                </td>
                <td className='text-xxs px-2 py-1 '>
                  <MyButton
                    onClick={() => handleDeleteClick(who)}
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

      {/* Edit Modal */}
      {selectedRow && (
        <FormPopup record={selectedRow} isOpen={isModelOpenEdit} onClose={handleModalCloseEdit} />
      )}

      {/* Add Modal */}
      {isModelOpenAdd && (
        <FormPopup record={null} isOpen={isModelOpenAdd} onClose={handleModalCloseAdd} />
      )}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />

      {/* Error message */}
      <div className='mt-2'>{message && <div className='text-red-600 mb-4'>{message}</div>}</div>
    </>
  )
}
