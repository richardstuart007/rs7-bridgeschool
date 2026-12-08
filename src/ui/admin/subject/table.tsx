'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tsb_subject (subjects). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup_Subject from '@/src/ui/admin/subject/formPopup'
import MaintPopup_Reference from '@/src/ui/admin/reference/tablePopup'
import MaintPopup_Questions from '@/src/ui/admin/questions/tablePopup'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Subject } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { table_check } from 'rs7-shared/table_check'
import { table_delete } from 'rs7-shared/table_delete'
import { MyButton } from 'rs7-shared/MyButton'
import MySelect from 'rs7-shared/MySelect'
import MySelectTable from 'rs7-shared/MySelectTable'
import { MyInput } from 'rs7-shared/MyInput'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface TableProps {
  initialRows?: table_Subject[]
  initialTotalPages?: number
}
export default function Table({ initialRows, initialTotalPages }: TableProps = {}) {
  const functionName = 'Table_Subject'
  //
  //  Selection
  //
  const LEVEL_OPTIONS = [
    { value: 'Beginner',     label: 'Beginner' },
    { value: 'Improver',     label: 'Improver' },
    { value: 'Intermediate', label: 'Intermediate' },
    { value: 'Advanced',     label: 'Advanced' },
    { value: 'Random',       label: 'Random' }
  ]

  const [owner, setowner] = useState<string | number>('')
  const [subject, setsubject] = useState<string | number>('')
  const [title, settitle] = useState<string | number>('')
  const [level, setlevel] = useState<string | number>('')
  //
  //  Data
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [row, setRow] = useState<table_Subject[]>(initialRows ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)

  const [isModelOpenEdit_subject, setIsModelOpenEdit_subject] = useState(false)
  const [isModelOpenEdit_reference, setIsModelOpenEdit_reference] = useState(false)
  const [isModelOpenEdit_questions, setIsModelOpenEdit_questions] = useState(false)
  const [isModelOpenAdd_subject, setIsModelOpenAdd_subject] = useState(false)
  const [selectedRow, setSelectedRow] = useState<table_Subject | null>(null)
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
  }, [currentPage, shouldFetchData, owner, subject, title, level])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'sb_owner', value: owner, operator: '=' },
      { column: 'sb_subject', value: subject, operator: 'LIKE' },
      { column: 'sb_title', value: title, operator: 'LIKE' },
      { column: 'sb_level', value: level, operator: '=' }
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
      const table = 'tsb_subject'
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
        orderBy: 'sb_owner, sb_subject',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setRow(dataResult.data)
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
  //  Edit
  //----------------------------------------------------------------------------------------------
  function handleClickEdit_subject(row: table_Subject) {
    setSelectedRow(row)
    setIsModelOpenEdit_subject(true)
  }
  function handleClickEdit_reference(row: table_Subject) {
    setSelectedRow(row)
    setIsModelOpenEdit_reference(true)
  }
  function handleClickEdit_questions(row: table_Subject) {
    setSelectedRow(row)
    setIsModelOpenEdit_questions(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Close Modal Edit
  //----------------------------------------------------------------------------------------------
  function handleModalCloseEdit_subject() {
    setTimeout(() => setIsModelOpenEdit_subject(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  function handleModalCloseEdit_reference() {
    setTimeout(() => setIsModelOpenEdit_reference(false), 0)

    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  function handleModalCloseEdit_questions() {
    setTimeout(() => setIsModelOpenEdit_questions(false), 0)

    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Close Modal Add
  //----------------------------------------------------------------------------------------------
  function handleModalCloseAdd_subject() {
    setTimeout(() => setIsModelOpenAdd_subject(false), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Delete
  //----------------------------------------------------------------------------------------------
  function handleDeleteClick_subject(row: table_Subject) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${row.sb_sbid}) : ${row.sb_title}?`,
      onConfirm: async () => {
        //
        // Check a list of tables if owner changes
        //
        const tableColumnValuePairs = [
          {
            table: 'trf_reference',
            whereColumnValuePairs: [{ column: 'rf_sbid', value: row.sb_sbid }]
          },
          {
            table: 'tqq_questions',
            whereColumnValuePairs: [{ column: 'qq_sbid', value: row.sb_sbid }]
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
          table: 'tsb_subject',
          whereColumnValuePairs: [{ column: 'sb_sbid', value: row.sb_sbid }]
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
          onClick={() => setIsModelOpenAdd_subject(true)}
          overrideClass='h-6 py-1  bg-green-500  hover:bg-green-600'
        >
          Add
        </MyButton>
        <p className='text-purple-600 pl-3'>Subject</p>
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
                Owner
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Subject
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Title
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Level
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Reference Count
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Questions Count
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                ID
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Edit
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
              {/* OWNER                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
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
              </th>
              {/* ................................................... */}
              {/* Subject                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <label htmlFor='subject' className='sr-only'>
                  Subject
                </label>
                <MyInput
                  id='subject'
                  name='subject'
                  overrideClass={`w-60 rounded-md border border-blue-500 text-xxs md:h-6 font-normal`}
                  type='text'
                  value={subject}
                  onChange={e => {
                    const value = e.target.value
                    setsubject(value)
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
                  overrideClass={`w-60 rounded-md border border-blue-500 text-xxs md:h-6 font-normal`}
                  type='text'
                  value={title}
                  onChange={e => {
                    const value = e.target.value
                    settitle(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* Level                                               */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <MySelect
                  id='level'
                  name='level'
                  options={LEVEL_OPTIONS}
                  value={level}
                  onChange={e => setlevel(e.target.value)}
                  overrideClass='w-32 text-xxs md:h-6'
                  includeBlank={true}
                />
              </th>
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white'>
            {row?.map(row => (
              <tr key={row.sb_sbid} className='w-full'>
                <td className='text-xxs px-2 py-1  '>{row.sb_owner}</td>
                <td className='text-xxs px-2 py-1  '>{row.sb_subject}</td>
                <td className='text-xxs px-2 py-1  '>{row.sb_title}</td>
                <td className='text-xxs px-2 py-1  '>{row.sb_level}</td>
                <td className='text-xxs px-2 py-1'>
                  <div className='flex justify-center'>
                    <MyButton
                      onClick={() => handleClickEdit_reference(row)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs'
                    >
                      {row.sb_cntreference}
                    </MyButton>
                  </div>
                </td>
                <td className='text-xxs px-2 py-1  '>
                  <div className='flex justify-center'>
                    <MyButton
                      onClick={() => handleClickEdit_questions(row)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs'
                    >
                      {' '}
                      {row.sb_cntquestions}
                    </MyButton>
                  </div>
                </td>
                <td className='text-xxs px-2 py-1  '>
                  <div className='flex justify-center'>{row.sb_sbid}</div>
                </td>
                <td className='text-xxs px-2 py-1 '>
                  <div className='flex justify-center'>
                    <MyButton
                      onClick={() => handleClickEdit_subject(row)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-blue-500 hover:bg-blue-600'
                    >
                      Edit
                    </MyButton>
                  </div>
                </td>
                <td className='text-xxs px-2 py-1 '>
                  <div className='flex justify-center'>
                    <MyButton
                      onClick={() => handleDeleteClick_subject(row)}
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
      {/* Edit Modal */}
      {selectedRow && (
        <FormPopup_Subject
          record={selectedRow}
          isOpen={isModelOpenEdit_subject}
          onClose={handleModalCloseEdit_subject}
        />
      )}
      {selectedRow && (
        <MaintPopup_Reference
          sbid={selectedRow.sb_sbid}
          owner={selectedRow.sb_owner}
          subject={selectedRow.sb_subject}
          isOpen={isModelOpenEdit_reference}
          onClose={handleModalCloseEdit_reference}
        />
      )}
      {selectedRow && (
        <MaintPopup_Questions
          sbid={selectedRow.sb_sbid}
          owner={selectedRow.sb_owner}
          subject={selectedRow.sb_subject}
          isOpen={isModelOpenEdit_questions}
          onClose={handleModalCloseEdit_questions}
        />
      )}

      {/* Add Modal */}
      {isModelOpenAdd_subject && (
        <FormPopup_Subject
          record={null}
          isOpen={isModelOpenAdd_subject}
          onClose={handleModalCloseAdd_subject}
        />
      )}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />

      {/* Error message */}
      <div className='mt-2'>{message && <div className='text-red-600 mb-4'>{message}</div>}</div>
    </>
  )
}
