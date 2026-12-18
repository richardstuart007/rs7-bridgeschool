'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of trf_reference (references). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//
//  3) CHANGE HISTORY
//    2026-12-19 — Delete now really runs table_check: a reference that still has questions
//                 (tqq_questions.qq_rfid) is not deleted and the message is shown instead
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup from '@/src/ui/admin/reference/formPopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Reference, table_ReferenceSubject } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter, JoinParams } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { table_delete } from 'rs7-shared/table_delete'
import { table_check } from 'rs7-shared/table_check'
import { update_sb_cntreference } from '@/src/lib/tables/tableSpecific/update_sb_cntreference'
import { MyButton } from 'rs7-shared/MyButton'
import { MyInput } from 'rs7-shared/MyInput'
import MySelect from 'rs7-shared/MySelect'
import MySelectTable from 'rs7-shared/MySelectTable'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface FormProps {
  selected_sbid?: number | undefined
  selected_owner?: string | undefined
  selected_subject?: string | undefined
  initialRows?: object[]
  initialTotalPages?: number
}
export default function Table({
  selected_sbid,
  selected_owner,
  selected_subject,
  initialRows,
  initialTotalPages
}: FormProps) {
  const functionName = 'Table_Reference'
  //
  //  Selection
  //
  const [owner, setowner] = useState<string | number>(selected_owner ? selected_owner : '')
  const [subject, setsubject] = useState<string | number>(selected_subject ? selected_subject : '')
  const [desc, setdesc] = useState('')
  const [who, setwho] = useState<string | number>('')
  const [ref, setref] = useState('')
  const [type, settype] = useState<string | number>('')
  const [pubtype, setpubtype] = useState('')
  const [questions, setquestions] = useState<number | string>('')
  //
  //  Data
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [tabledata, setTabledata] = useState<(table_Reference | table_ReferenceSubject)[]>(
    (initialRows as (table_Reference | table_ReferenceSubject)[]) ?? []
  )
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)
  //
  //  Maintenance
  //
  const [isModelOpenEdit, setIsModelOpenEdit] = useState(false)
  const [isModelOpenAdd, setIsModelOpenAdd] = useState(false)
  const [selectedRow, setSelectedRow] = useState<table_Reference | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogInt>({
    isOpen: false,
    title: '',
    subTitle: '',
    onConfirm: () => {}
  })
  //......................................................................................
  // Reset the subject when the owner changes
  //......................................................................................
  useEffect(() => {
    if (!selected_subject) setsubject('')
  }, [selected_subject, owner])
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
  }, [currentPage, shouldFetchData, owner, subject, who, type, pubtype, ref, desc, questions])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'rf_owner', value: owner, operator: '=' },
      { column: 'rf_subject', value: subject, operator: '=' },
      { column: 'rf_who', value: who, operator: '=' },
      { column: 'rf_type', value: type, operator: '=' },
      { column: 'rf_pubtype', value: pubtype, operator: '=' },
      { column: 'rf_ref', value: ref, operator: 'LIKE' },
      { column: 'rf_desc', value: desc, operator: 'LIKE' },
      { column: 'rf_cntquestions', value: questions, operator: '>=' }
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
      const table = 'trf_reference'
      //
      //  Distinct
      //
      let distinctColumns: string[] = []
      distinctColumns = ['rf_owner', 'rf_subject', 'rf_ref']
      //
      //  Joins
      //
      const joins: JoinParams[] = [
        { table: 'tuo_usersowner', on: 'rf_owner = uo_owner' },
        { table: 'tsb_subject', on: 'rf_sbid = sb_sbid' }
      ]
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
        joins,
        filters,
        orderBy: 'rf_owner, rf_subject, rf_ref',
        limit: ROWS_PER_PAGE,
        offset,
        distinctColumns
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setTabledata(dataResult.data)
      //
      //  Total number of pages
      //
      const totalPagesResult = await fetchTotalPages({
        caller: functionName,
        table,
        joins,
        filters,
        items_per_page: ROWS_PER_PAGE,
        distinctColumns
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
  //  Edit
  //----------------------------------------------------------------------------------------------
  function handleClickEdit(tabledata: table_Reference) {
    setSelectedRow(tabledata)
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
  function handleDeleteClick(tabledata: table_Reference) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${tabledata.rf_rfid}) : ${tabledata.rf_desc}?`,
      onConfirm: () => performDelete(tabledata)
    })
  }
  //----------------------------------------------------------------------------------------------
  //  Perform the delete
  //----------------------------------------------------------------------------------------------
  async function performDelete(tabledata: table_Reference) {
    try {
      //
      //  Questions still linked to this reference — don't delete, show the message
      //
      const tableColumnValuePairs = [
        {
          table: 'tqq_questions',
          whereColumnValuePairs: [{ column: 'qq_rfid', value: tabledata.rf_rfid }]
        }
      ]
      const exists = await table_check(tableColumnValuePairs)
      if (!exists.ok || exists.data.found) {
        setMessage(exists.ok ? exists.data.message : (exists.error ?? 'Check failed'))
        setConfirmDialog({ ...confirmDialog, isOpen: false })
        //
        //  Clear the message after some seconds
        //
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
        table: 'trf_reference',
        whereColumnValuePairs: [{ column: 'rf_rfid', value: tabledata.rf_rfid }]
      }
      await table_delete(Params)
      //
      //  update counts in Subject
      //
      await update_sb_cntreference(tabledata.rf_sbid, functionName)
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
  const showMessage = message !== null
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
        <p className='text-purple-600 pl-3'>Reference</p>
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
              <th scope='col' className='text-xs   px-2'>
                sbid
              </th>
              <th scope='col' className='text-xs   px-2'>
                Owner
              </th>
              <th scope='col' className='text-xs   px-2'>
                Subject
              </th>
              <th scope='col' className='text-xs   px-2'>
                rfid
              </th>
              <th scope='col' className='text-xs   px-2'>
                Ref
              </th>
              <th scope='col' className='text-xs   px-2'>
                Description
              </th>
              <th scope='col' className='text-xs   px-2'>
                Who
              </th>
              <th scope='col' className='text-xs   px-2'>
                Type
              </th>
              <th scope='col' className='text-xs   px-2'>
                PubType
              </th>
              <th scope='col' className='text-xs   px-2 text-center'>
                Questions
              </th>
              <th scope='col' className='text-xs   px-2 text-center'>
                Edit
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
              {/* sbid                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'>
                {selected_sbid ? <h1>{selected_sbid}</h1> : null}
              </th>
              {/* ................................................... */}
              {/* OWNER                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                {selected_owner ? (
                  <h1>{selected_owner}</h1>
                ) : (
                  <MySelectTable
                    selectedOption={owner}
                    setSelectedOption={setowner}
                    searchEnabled={false}
                    name='owner'
                    table='tow_owner'
                    optionLabel='ow_owner'
                    optionValue='ow_owner'
                    overrideClass_Dropdown='w-28 text-xxs md:h-6'
                    includeBlank={true}
                  />
                )}
              </th>
              {/* ................................................... */}
              {/* SUBJECT                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'>
                {selected_subject ? (
                  <h1>{selected_subject}</h1>
                ) : owner === '' ? null : (
                  <MySelectTable
                    selectedOption={subject}
                    setSelectedOption={setsubject}
                    name='subject'
                    table='tsb_subject'
                    whereColumnValuePairs={[{ column: 'sb_owner', value: owner }]}
                    optionLabel='sb_title'
                    optionValue='sb_subject'
                    overrideClass_Dropdown='w-72 text-xxs md:h-6'
                    includeBlank={true}
                  />
                )}
              </th>
              {/* ................................................... */}
              {/* ID                                          */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'></th>
              {/* ................................................... */}
              {/* REF                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 '>
                <label htmlFor='ref' className='sr-only'>
                  Reference
                </label>
                <MyInput
                  id='ref'
                  name='ref'
                  overrideClass={`w-60 md:h-6 rounded-md border border-blue-500 py-2 font-normal text-xxs`}
                  type='text'
                  value={ref}
                  onChange={e => {
                    const value = e.target.value
                    setref(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* DESC                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <label htmlFor='desc' className='sr-only'>
                  Description
                </label>
                <MyInput
                  id='desc'
                  name='desc'
                  overrideClass={`w-60 md:h-6 rounded-md border border-blue-500 py-2 font-normal text-xxs`}
                  type='text'
                  value={desc}
                  onChange={e => {
                    const value = e.target.value
                    setdesc(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* WHO                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'>
                <MySelectTable
                  selectedOption={who}
                  setSelectedOption={setwho}
                  name='who'
                  table='twh_who'
                  optionLabel='wh_title'
                  optionValue='wh_who'
                  overrideClass_Dropdown='w-28 text-xxs md:h-6'
                  includeBlank={true}
                />
              </th>
              {/* ................................................... */}
              {/* type                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'>
                <MySelectTable
                  selectedOption={type}
                  setSelectedOption={settype}
                  name='type'
                  table='trt_reftype'
                  optionLabel='rt_title'
                  optionValue='rt_type'
                  overrideClass_Dropdown='w-28 text-xxs md:h-6'
                  includeBlank={true}
                />
              </th>
              {/* ................................................... */}
              {/* pubtype                                              */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'>
                <MySelect
                  value={pubtype}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setpubtype(e.target.value)}
                  options={['', 'Learn', 'Solution']}
                  overrideClass='w-24 text-xxs md:h-6'
                />
              </th>
              {/* ................................................... */}
              {/* Questions                                           */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2 text-center'>
                <MyInput
                  id='questions'
                  name='questions'
                  overrideClass={`w-12 md:h-6 rounded-md border border-blue-500 px-2 font-normal text-xxs text-center`}
                  type='text'
                  value={questions}
                  onChange={e => {
                    const value = e.target.value
                    const numValue = Number(value)
                    const parsedValue = isNaN(numValue) ? '' : numValue
                    setquestions(parsedValue)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* View/Quiz                                       */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'></th>
              <th scope='col' className='text-xs  px-2'></th>
              {/* ................................................... */}
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white '>
            {tabledata?.map(tabledata => (
              <tr key={tabledata.rf_rfid} className='w-full'>
                <td className='text-xxs px-2 pt-2 text-left'>{tabledata.rf_sbid}</td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_owner}</td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_subject}</td>
                <td className='text-xxs px-2 pt-2 text-left'>{tabledata.rf_rfid}</td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_ref}</td>
                <td className='text-xxs px-2 pt-2'>
                  {tabledata.rf_desc.length > 40
                    ? `${tabledata.rf_desc.slice(0, 35)}...`
                    : tabledata.rf_desc}
                </td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_who}</td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_type}</td>
                <td className='text-xxs px-2 pt-2'>{tabledata.rf_pubtype}</td>
                {/* ................................................... */}
                {/* Questions                                            */}
                {/* ................................................... */}
                {'rf_cntquestions' in tabledata && (
                  <td className='text-xxs px-2 pt-2 text-center'>
                    {tabledata.rf_cntquestions > 0 ? tabledata.rf_cntquestions : ' '}
                  </td>
                )}
                {/* ................................................... */}
                {/* MyButton  1                                                 */}
                {/* ................................................... */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex justify-center items-center'>
                    <MyButton
                      onClick={() => handleClickEdit(tabledata)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-blue-500 hover:bg-blue-600'
                    >
                      Edit
                    </MyButton>
                  </div>
                </td>
                {/* ................................................... */}
                {/* MyButton  2                                                 */}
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

      {/* Edit Modal */}
      {selectedRow && (
        <FormPopup
          referenceRecord={selectedRow}
          isOpen={isModelOpenEdit}
          onClose={handleModalCloseEdit}
        />
      )}

      {/* Add Modal */}
      {isModelOpenAdd && (
        <FormPopup
          selected_owner={selected_owner}
          selected_subject={selected_subject}
          isOpen={isModelOpenAdd}
          onClose={handleModalCloseAdd}
        />
      )}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />

      {/* Delete blocked message */}
      <div className='mt-2'>{showMessage && <div className='text-red-600 mb-4'>{message}</div>}</div>

      {/* ---------------------------------------------------------------------------------- */}
    </>
  )
}
