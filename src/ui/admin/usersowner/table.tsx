'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tuo_usersowner (user/owner links). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//      selected_uid                   — when set, scopes the list to one user
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup from '@/src/ui/admin/usersowner/formPopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Usersowner } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { table_delete } from 'rs7-shared/table_delete'
import MySelectTable from 'rs7-shared/MySelectTable'
import { MyButton } from 'rs7-shared/MyButton'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface FormProps {
  selected_uid?: number | null
  initialRows?: object[]
  initialTotalPages?: number
}
export default function Table({ selected_uid, initialRows, initialTotalPages }: FormProps) {
  const functionName = 'Table_UsersOwner'
  //
  //  Selection
  //
  const [uid, setuid] = useState<string | number>(selected_uid ? selected_uid : 0)
  const [owner, setowner] = useState<string | number>('')
  //
  //  Data
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [tabledata, setTabledata] = useState<table_Usersowner[]>(
    (initialRows as table_Usersowner[]) ?? []
  )
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)

  //
  //  Maintenance
  //
  const [isModelOpenAdd, setIsModelOpenAdd] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogInt>({
    isOpen: false,
    title: '',
    subTitle: '',
    onConfirm: () => {}
  })
  //......................................................................................
  // Fetch on mount and when shouldFetchData changes
  //......................................................................................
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
  }, [currentPage, shouldFetchData, uid, owner])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'uo_usid', value: uid, operator: '=' },
      { column: 'uo_owner', value: owner, operator: 'LIKE' }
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
      const table = 'tuo_usersowner'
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
        orderBy: 'uo_usid, uo_owner',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setTabledata(dataResult.data)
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
      console.error('Error fetching tuo_usersowner:', error)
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
  function handleDeleteClick(tabledata: table_Usersowner) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete?`,
      onConfirm: () => performDelete(tabledata)
    })
  }
  //----------------------------------------------------------------------------------------------
  //  Perform the delete
  //----------------------------------------------------------------------------------------------
  async function performDelete(tabledata: table_Usersowner) {
    try {
      //
      // Call the server function to delete
      //
      const Params = {
        caller: functionName,
        table: 'tuo_usersowner',
        whereColumnValuePairs: [
          { column: 'uo_usid', value: tabledata.uo_usid },
          { column: 'uo_owner', value: tabledata.uo_owner }
        ]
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
    } catch (error) {
      console.error('Error during deletion:', error)
    }
    setConfirmDialog({ ...confirmDialog, isOpen: false })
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
        <p className='text-purple-600 pl-3'>UsersOwner</p>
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
            <tr className=''>
              <th scope='col' className='text-xs   px-2 text-center'>
                User
              </th>
              <th scope='col' className='text-xs   px-2 text-center'>
                Owner
              </th>
              <th scope='col' className='text-xs   px-2 text-center'>
                Delete
              </th>
            </tr>
            {/* ---------------------------------------------------------------------------------- */}
            {/* DROPDOWN & SEARCHES             */}
            {/* ---------------------------------------------------------------------------------- */}
            <tr className=' align-bottom'>
              {/* ................................................... */}
              {/* USER                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2 text-center'>
                {selected_uid ? (
                  <h1>{selected_uid}</h1>
                ) : (
                  <MySelectTable
                    selectedOption={uid}
                    setSelectedOption={setuid}
                    searchEnabled={true}
                    name='uid'
                    table='tus_users'
                    optionLabel='us_name'
                    optionValue='us_usid'
                    overrideClass_Dropdown='w-48 text-xxs md:h-6'
                    includeBlank={true}
                  />
                )}
              </th>
              {/* ................................................... */}
              {/* OWNER                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2 text-center'>
                <MySelectTable
                  selectedOption={owner}
                  setSelectedOption={setowner}
                  searchEnabled={false}
                  name='owner'
                  table='tow_owner'
                  optionLabel='ow_owner'
                  optionValue='ow_owner'
                  overrideClass_Dropdown='w-48 text-xxs md:h-6'
                  includeBlank={true}
                />
              </th>
              {/* ................................................... */}
              {/* Edit                                      */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2 text-center'></th>
              {/* ................................................... */}
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white '>
            {tabledata?.map(tabledata => (
              <tr key={`${tabledata.uo_usid}${tabledata.uo_owner}`} className='w-full'>
                {/* ---------------------------------------------------------------------------------- */}
                {/* DATA                                 */}
                {/* ---------------------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center'>{tabledata.uo_usid}</td>
                <td className='text-xxs px-2 py-1 text-center'>{tabledata.uo_owner}</td>
                {/* ................................................... */}
                {/* MyButton                                                  */}
                {/* ................................................... */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    <MyButton
                      onClick={() => handleDeleteClick(tabledata)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-red-500 hover:bg-red-600'
                    >
                      Delete
                    </MyButton>
                  </div>
                </td>
                {/* ---------------------------------------------------------------------------------- */}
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
      <>
        {/* Add Modal */}
        {isModelOpenAdd && <FormPopup isOpen={isModelOpenAdd} onClose={handleModalCloseAdd} />}

        {/* Confirmation Dialog */}
        <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />
      </>
      {/* ---------------------------------------------------------------------------------- */}
    </>
  )
}
