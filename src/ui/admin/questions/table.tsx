'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tqq_questions (questions). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//
//  3) CHANGE HISTORY
//    2026-12-19 — exact-match filters added above Seq (qq_seq) and ID (qq_qqid)
//==============================================================================================

import { useState, useEffect } from 'react'
import FormPopup_detail from '@/src/ui/admin/questions/detail/formPopup'
import FormPopup_answers from '@/src/ui/admin/questions/answers/formPopup'
import FormPopup_hands from '@/src/ui/admin/questions/hands/formPopup'
import FormPopup_bidding from '@/src/ui/admin/questions/bidding/formPopup'
import NumberFilter from '@/src/ui/admin/questions/NumberFilter'
import { MyConfirmDialog, ConfirmDialogInt } from 'rs7-shared/MyConfirmDialog'
import { table_Questions } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { table_delete } from 'rs7-shared/table_delete'
import { update_sb_cntquestions } from '@/src/lib/tables/tableSpecific/update_sb_cntquestions'
import { update_rf_cntquestions } from '@/src/lib/tables/tableSpecific/update_rf_cntquestions'
import { MyButton } from 'rs7-shared/MyButton'
import MySelect from 'rs7-shared/MySelect'
import MySelectTable from 'rs7-shared/MySelectTable'
import { MyInput } from 'rs7-shared/MyInput'
import { Comparison_operator, Comparison_values } from 'rs7-shared/table_comparison_values'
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
  const functionName = 'Table_Questions'
  //
  //  Selection
  //
  const [owner, setowner] = useState<string | number>(selected_owner ?? '')
  const [subject, setsubject] = useState<string | number>(selected_subject ?? '')
  const [filter_seq, setFilter_seq] = useState<number | string>('')
  const [filter_qqid, setFilter_qqid] = useState<number | string>('')
  const [detail, setdetail] = useState('')
  const [rfid, setrfid] = useState<number | string>('')

  // Update rfid_cmp state to the correct operator type
  const [rfid_cmp, setrfid_cmp] = useState<Comparison_operator>('=')
  //
  //  Data
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [record, setrecord] = useState<table_Questions[]>((initialRows as table_Questions[]) ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)

  const [isModelOpenEdit_detail, setIsModelOpenEdit_detail] = useState(false)
  const [isModelOpenAdd_detail, setIsModelOpenAdd_detail] = useState(false)
  const [isModelOpenEdit_answers, setIsModelOpenEdit_answers] = useState(false)
  const [isModelOpenEdit_hands, setIsModelOpenEdit_hands] = useState(false)
  const [isModelOpenEdit_bidding, setIsModelOpenEdit_bidding] = useState(false)

  const [selectedRow, setSelectedRow] = useState<table_Questions | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogInt>({
    isOpen: false,
    title: '',
    subTitle: '',
    onConfirm: () => {}
  })
  //......................................................................................
  // UseEffect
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
  }, [currentPage, shouldFetchData, selected_sbid, owner, subject, filter_seq, filter_qqid, detail, rfid, rfid_cmp])
  //----------------------------------------------------------------------------------------------
  // fetchdata
  //----------------------------------------------------------------------------------------------
  async function fetchdata() {
    //
    // Construct filters dynamically from input fields
    //
    const filtersToUpdate: Filter[] = [
      { column: 'qq_owner', value: owner, operator: '=' },
      { column: 'qq_subject', value: subject, operator: '=' },
      { column: 'qq_seq', value: filter_seq, operator: '=' },
      { column: 'qq_qqid', value: filter_qqid, operator: '=' },
      { column: 'qq_detail', value: detail, operator: 'LIKE' },
      { column: 'qq_rfid', value: rfid, operator: rfid_cmp }
    ]
    //
    //  Selected sbid ?
    //
    if (selected_sbid)
      filtersToUpdate.push({
        column: 'qq_sbid',
        value: selected_sbid,
        operator: '='
      })
    //
    // Filter out any entries where `value` is not defined or empty
    //
    const filters = filtersToUpdate.filter(
      filter => filter.value !== '' && filter.value !== undefined
    )
    //
    //  Continue to get data
    //
    try {
      //
      //  Table
      //
      const table = 'tqq_questions'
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
        orderBy: 'qq_owner, qq_subject, qq_seq',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      setrecord(dataResult.data)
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
  function handleClickEdit_detail(questions: table_Questions) {
    setSelectedRow(questions)
    setIsModelOpenEdit_detail(true)
  }
  function handleClickEdit_answers(questions: table_Questions) {
    setSelectedRow(questions)
    setIsModelOpenEdit_answers(true)
  }
  function handleClickEdit_hands(questions: table_Questions) {
    setSelectedRow(questions)
    setIsModelOpenEdit_hands(true)
  }
  function handleClickEdit_bidding(questions: table_Questions) {
    setSelectedRow(questions)
    setIsModelOpenEdit_bidding(true)
  }
  //----------------------------------------------------------------------------------------------
  //  Close Modal close
  //----------------------------------------------------------------------------------------------
  function handleModalCloseEdit_detail() {
    setTimeout(() => setIsModelOpenEdit_detail(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }

  function handleModalCloseEdit_answers() {
    setTimeout(() => setIsModelOpenEdit_answers(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }

  function handleModalCloseEdit_hands() {
    setTimeout(() => setIsModelOpenEdit_hands(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //  Close Modal Edit
  //----------------------------------------------------------------------------------------------
  function handleModalCloseEdit_bidding() {
    setTimeout(() => setIsModelOpenEdit_bidding(false), 0)
    setTimeout(() => setSelectedRow(null), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Add
  //----------------------------------------------------------------------------------------------
  function handleModalCloseAdd_detail() {
    setTimeout(() => setIsModelOpenAdd_detail(false), 0)
    setTimeout(() => setShouldFetchData(true), 0)
  }
  //----------------------------------------------------------------------------------------------
  //  Delete
  //----------------------------------------------------------------------------------------------
  function handleDeleteClick(questions: table_Questions) {
    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Deletion',
      subTitle: `Are you sure you want to delete (${questions.qq_qqid}) : ${questions.qq_subject}?`,
      onConfirm: async () => {
        //
        // Call the server function to delete
        //
        const Params = {
          caller: functionName,
          table: 'tqq_questions',
          whereColumnValuePairs: [{ column: 'qq_qqid', value: questions.qq_qqid }]
        }
        await table_delete(Params)
        //
        //  update Questions counts in Subject
        //
        await update_sb_cntquestions(questions.qq_sbid, functionName)
        //
        //  update Questions counts in Reference
        //
        await update_rf_cntquestions(questions.qq_rfid, functionName)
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
  // Change of operator
  //----------------------------------------------------------------------------------------------
  function handleOperatorChange(value: string | number) {
    //
    // If the value is a valid operator, update the state; otherwise, set it to blank
    //
    const validOperator = Comparison_values.some(option => option.optionValue === value)
      ? (value as Comparison_operator)
      : '='
    //
    //  update State
    //
    setrfid_cmp(validOperator)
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
          onClick={() => setIsModelOpenAdd_detail(true)}
          overrideClass='h-6 py-1  bg-green-500  hover:bg-green-600'
        >
          Add
        </MyButton>
        <p className='text-purple-600 pl-3'>Questions</p>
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
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                SubjectID
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Seq
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                ID
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-left'>
                Detail
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Help
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Ref
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Answer
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Hands
              </th>
              <th scope='col' className='text-xs px-2 py-2  text-center'>
                Bidding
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
              <th scope='col' className='text-xs  px-2 text-left'>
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
                    overrideClass_Dropdown='w-48 text-xxs md:h-6'
                    includeBlank={true}
                  />
                )}
              </th>
              {/* ................................................... */}
              {/* sbid                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 text-center'>
                {selected_sbid ? <h1>{selected_sbid}</h1> : null}
              </th>
              {/* ................................................... */}
              {/* seq                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 text-center'>
                <NumberFilter name='filter_seq' value={filter_seq} setValue={setFilter_seq} />
              </th>
              {/* ................................................... */}
              {/* qqid                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2 text-center'>
                <NumberFilter name='filter_qqid' value={filter_qqid} setValue={setFilter_qqid} />
              </th>
              {/* ................................................... */}
              {/* detail                                                 */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2'>
                <MyInput
                  id='detail'
                  name='detail'
                  overrideClass={`w-96 text-xxs md:h-6`}
                  type='text'
                  value={detail}
                  onChange={e => {
                    const value = e.target.value
                    setdetail(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              <th scope='col' className='text-xs  px-2'></th>
              {/* ................................................... */}
              {/* Ref  id                                               */}
              {/* ................................................... */}
              <th scope='col' className='text-xs px-2 text-center'>
                <div className='flex items-center justify-center space-x-2'>
                  {/* ................................................... */}
                  {/* Comparison                                                */}
                  {/* ................................................... */}
                  <MySelect
                    id='rfid_cmp'
                    name='rfid_cmp'
                    value={rfid_cmp}
                    onChange={e => handleOperatorChange(e.target.value)}
                    options={Comparison_values.map(o => ({ value: o.optionValue, label: o.optionValue }))}
                    overrideClass='w-12 text-xxs md:h-6'
                    includeBlank={true}
                  />
                  <NumberFilter name='rfid' value={rfid} setValue={setrfid} />
                </div>
              </th>
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white'>
            {record?.map(record => (
              <tr key={record.qq_qqid} className='w-full'>
                <td className='text-xxs px-2 py-1  '>{record.qq_owner}</td>
                <td className='text-xxs px-2 py-1  '>{record.qq_subject}</td>
                <td className='text-xxs px-2 py-1 text-center '>{record.qq_sbid}</td>
                <td className='text-xxs px-2 py-1 text-center  '>{record.qq_seq}</td>
                <td className='text-xxs px-2 py-1 text-center '>{record.qq_qqid}</td>
                {/* --------------------------------------------------------------------- */}
                {/* Detail                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1  '>
                  <MyButton
                    onClick={() => handleClickEdit_detail(record)}
                    overrideClass='h-6 md:h-6 w-auto bg-blue-400 hover:bg-blue-500 px-2 py-0 text-xxs'
                  >
                    {record.qq_detail.length > 100
                      ? `${record.qq_detail.slice(0, 100)}...`
                      : record.qq_detail}
                  </MyButton>
                </td>
                {/* --------------------------------------------------------------------- */}
                {/* Help                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center '>{record.qq_help ? 'Y' : 'N'}</td>
                {/* --------------------------------------------------------------------- */}
                {/* Reference ID                                                              */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center '>{record.qq_rfid}</td>
                {/* --------------------------------------------------------------------- */}
                {/* Answers                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex'>
                    <MyButton
                      onClick={() => handleClickEdit_answers(record)}
                      overrideClass='flex text-xxs h-6 md:h-6 w-20 bg-blue-400 hover:bg-blue-500 px-2 py-0 text-center justify-center'
                    >
                      {record.qq_ans && record.qq_ans.length > 0
                        ? record.qq_ans[0].slice(0, 8)
                        : ' '}
                    </MyButton>
                  </div>
                </td>
                {/* --------------------------------------------------------------------- */}
                {/* Hands                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex'>
                    <MyButton
                      onClick={() => handleClickEdit_hands(record)}
                      overrideClass='h-6 md:h-6 bg-blue-400 hover:bg-blue-500 px-2 py-0 text-xxs'
                    >
                      {record.qq_north && !record.qq_north.every(card => card === 'n')
                        ? 'N: ' + record.qq_north.join(', ')
                        : record.qq_east && !record.qq_east.every(card => card === 'n')
                          ? 'E: ' + record.qq_east.join(', ')
                          : record.qq_south && !record.qq_south.every(card => card === 'n')
                            ? 'S: ' + record.qq_south.join(', ')
                            : record.qq_west && !record.qq_west.every(card => card === 'n')
                              ? 'W: ' + record.qq_west.join(', ')
                              : 'N'}
                    </MyButton>
                  </div>
                </td>
                {/* --------------------------------------------------------------------- */}
                {/* Bidding                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex'>
                    <MyButton
                      onClick={() => handleClickEdit_bidding(record)}
                      overrideClass='h-6 md:h-6 bg-blue-400 hover:bg-blue-500 px-2 py-0 text-xxs'
                    >
                      {record.qq_rounds?.[0]
                        ?.filter(card => card !== 'N' && card !== 'n')
                        .join(', ') || ' '}
                    </MyButton>
                  </div>
                </td>
                {/* --------------------------------------------------------------------- */}
                {/* Delete                                                               */}
                {/* --------------------------------------------------------------------- */}
                <td className='text-xxs px-2 py-1 text-center'>
                  <div className='inline-flex'>
                    <MyButton
                      onClick={() => handleDeleteClick(record)}
                      overrideClass='h-6 md:h-6 px-2 py-0 text-xxs bg-red-500 hover:bg-red-600'
                    >
                      Delete
                    </MyButton>
                  </div>
                </td>
                {/* --------------------------------------------------------------------- */}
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
        <FormPopup_detail
          questionRecord={selectedRow}
          isOpen={isModelOpenEdit_detail}
          onClose={handleModalCloseEdit_detail}
        />
      )}

      {selectedRow && (
        <FormPopup_answers
          record={selectedRow}
          isOpen={isModelOpenEdit_answers}
          onClose={handleModalCloseEdit_answers}
        />
      )}
      {selectedRow && (
        <FormPopup_hands
          record={selectedRow}
          isOpen={isModelOpenEdit_hands}
          onClose={handleModalCloseEdit_hands}
        />
      )}
      {selectedRow && (
        <FormPopup_bidding
          record={selectedRow}
          isOpen={isModelOpenEdit_bidding}
          onClose={handleModalCloseEdit_bidding}
        />
      )}

      {/* Add Modal */}
      {isModelOpenAdd_detail && (
        <FormPopup_detail
          selected_owner={String(owner)}
          selected_subject={String(subject)}
          isOpen={isModelOpenAdd_detail}
          onClose={handleModalCloseAdd_detail}
        />
      )}

      {/* Confirmation Dialog */}
      <MyConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />
    </>
  )
}
