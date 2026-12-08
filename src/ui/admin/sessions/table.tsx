'use client'

//==============================================================================================
//  1) DESCRIPTION
//    Table — paginated, per-column-filtered admin list of tss_sessions (sessions). Server-side
//    pagination via fetchFiltered / fetchTotalPages (skipCache); Add / Edit open the
//    matching FormPopup; Delete runs table_check for FK references first, then table_delete.
//
//    Parameters:
//      initialRows / initialTotalPages — first page pre-fetched on the server (optional)
//==============================================================================================

import { useState, useEffect } from 'react'
import { table_SessionsUser } from '@/src/lib/tables/definitions'
import { fetchFiltered } from 'rs7-shared/fetchFiltered'
import { fetchTotalPages } from 'rs7-shared/fetchTotalPages'
import type { Filter, JoinParams } from 'rs7-shared/structures'
import MyPagination from 'rs7-shared/MyPagination'
import { MyInput } from 'rs7-shared/MyInput'
import { convertUTCtoLocal } from '@/src/lib/convertUTCtoLocal'
import { ROWS_PER_PAGE } from '@/src/lib/tableUtils'

interface TableProps {
  initialRows?: table_SessionsUser[]
  initialTotalPages?: number
}
export default function Table({ initialRows, initialTotalPages }: TableProps = {}) {
  const functionName = 'Table_Sessions'
  //
  //  Input selection
  //
  const [uid, setuid] = useState(0)
  const [id, setid] = useState(0)
  const [name, setname] = useState('')
  const [email, setemail] = useState('')
  const [provider, setprovider] = useState('')

  //
  //  Show flags
  //
  //
  //  Other state
  //
  const [currentPage, setcurrentPage] = useState(1)
  const [tabledata, settabledata] = useState<table_SessionsUser[]>(initialRows ?? [])
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages ?? 0)
  const [shouldFetchData, setShouldFetchData] = useState(false)
  //......................................................................................
  // Fetch on mount and when shouldFetchData changes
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
  }, [currentPage, email, provider, id, uid, name])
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
      { column: 'us_provider', value: provider, operator: 'LIKE' },
      { column: 'ss_ssid', value: id, operator: '>=' },
      { column: 'ss_usid', value: uid, operator: '=' }
    ]
    //
    // Filter out any entries where `value` is not defined or empty
    //
    const filters = filtersToUpdate.filter(filter => filter.value)

    try {
      //
      //  Table
      //
      const table = 'tss_sessions'
      //
      //  Joins
      //
      const joins: JoinParams[] = [{ table: 'tus_users', on: 'ss_usid = us_usid' }]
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
        orderBy: 'ss_ssid DESC',
        limit: ROWS_PER_PAGE,
        offset,
        skipCache: true
      })
      if (!dataResult.ok) throw new Error(dataResult.error ?? 'fetchFiltered failed')
      settabledata(dataResult.data)
      //
      //  Total number of pages
      //
      const totalPagesResult = await fetchTotalPages({
        caller: functionName,
        table,
        joins,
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
      console.error('Error fetching Sessions:', error)
    }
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
          <thead className='sticky top-0 z-10 bg-gray-50 text-left font-normal text-xs'>
            {/* ---------------------------------------------------------------------------------- */}
            {/** HEADINGS                                                                */}
            {/** -------------------------------------------------------------------- */}
            <tr className=''>
              <th scope='col' className=' font-medium px-2 text-center'>
                ID
              </th>
              <th scope='col' className=' font-medium px-2 text-center'>
                Date
              </th>
              <th scope='col' className=' font-medium px-2 text-center'>
                UID
              </th>
              <th scope='col' className=' font-medium px-2'>
                Name
              </th>
              <th scope='col' className=' font-medium px-2'>
                Email
              </th>
              <th scope='col' className=' font-medium px-2 text-center'>
                Provider
              </th>
            </tr>
            {/* ---------------------------------------------------------------------------------- */}
            {/* DROPDOWN & SEARCHES             */}
            {/* ---------------------------------------------------------------------------------- */}
            <tr className='text-xs align-bottom'>
              {/* ................................................... */}
              {/* id                                                 */}
              {/* ................................................... */}
              <th scope='col' className='px-2'>
                <div className='text-center'>
                  <MyInput
                    id='id'
                    name='id'
                    overrideClass={`w-16 rounded-md border border-blue-500 font-normal text-xxs md:h-6 text-center`}
                    type='number'
                    value={id || ''}
                    onChange={e => {
                      const value = e.target.value
                      setid(Number(value) || 0)
                    }}
                  />
                </div>
              </th>
              <th scope='col' className=''></th>
              {/* ................................................... */}
              {/* uid                                                 */}
              {/* ................................................... */}
              <th scope='col' className='px-2'>
                <div className='text-center'>
                  <MyInput
                    id='uid'
                    name='uid'
                    overrideClass={`w-16 rounded-md border border-blue-500 font-normal text-xxs md:h-6 text-center`}
                    type='number'
                    value={uid || ''}
                    onChange={e => {
                      const value = e.target.value
                      setuid(Number(value) || 0)
                    }}
                  />
                </div>
              </th>
              {/* ................................................... */}
              {/* name                                                 */}
              {/* ................................................... */}
              <th scope='col' className='px-2'>
                <MyInput
                  id='name'
                  name='name'
                  overrideClass={`w-72 rounded-md border border-blue-500 font-normal text-xxs md:h-6`}
                  type='text'
                  value={name}
                  onChange={e => {
                    const value = e.target.value
                    setname(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* email                                                 */}
              {/* ................................................... */}
              <th scope='col' className='px-2'>
                <MyInput
                  id='email'
                  name='email'
                  overrideClass={`w-72 rounded-md border border-blue-500 font-normal text-xxs md:h-6`}
                  type='text'
                  value={email}
                  onChange={e => {
                    const value = e.target.value
                    setemail(value)
                  }}
                />
              </th>
              {/* ................................................... */}
              {/* provider                                                 */}
              {/* ................................................... */}
              <th scope='col' className='px-2'>
                <div className='text-center'>
                  <MyInput
                    id='provider'
                    name='provider'
                    overrideClass={`w-32 rounded-md border border-blue-500 font-normal text-xxs md:h-6 text-center`}
                    type='text'
                    value={provider}
                    onChange={e => {
                      const value = e.target.value
                      setprovider(value)
                    }}
                  />
                </div>
              </th>
            </tr>
          </thead>
          {/* ---------------------------------------------------------------------------------- */}
          {/* BODY                                 */}
          {/* ---------------------------------------------------------------------------------- */}
          <tbody className='bg-white text-xxs'>
            {tabledata && tabledata.length > 0 ? (
              tabledata?.map(tabledata => (
                <tr key={tabledata.ss_ssid} className='w-full'>
                  <td className='px-2 text-center'>{tabledata.ss_ssid}</td>
                  <td className='px-2 text-center'>
                    {convertUTCtoLocal({
                      datetimeUTC: tabledata.ss_datetime
                    })}
                  </td>
                  <td className='px-2 text-center'>{tabledata.ss_usid}</td>
                  <td className='px-2 '>{tabledata.us_name}</td>
                  <td className='px-2 '>{tabledata.us_email}</td>
                  <td className='px-2 text-center   '>{tabledata.us_provider}</td>

                  {/* ---------------------------------------------------------------------------------- */}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8}>No data available</td>
              </tr>
            )}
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
    </>
  )
}
