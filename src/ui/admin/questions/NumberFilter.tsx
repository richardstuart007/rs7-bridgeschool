'use client'

//==============================================================================================
//  1) DESCRIPTION
//    NumberFilter — the number box above a numeric column of the questions table (Seq, ID,
//    Ref). Anything that is not a number clears the filter.
//
//    Parameters:
//      name      — the input's id and name
//      value     — the current filter value ('' = no filter)
//      setValue  — called with the number typed, or '' when blank or not a number
//==============================================================================================

import { MyInput } from 'rs7-shared/MyInput'

type Props = {
  name: string
  value: number | string
  setValue: (value: number | string) => void
}

export default function NumberFilter({ name, value, setValue }: Props) {
  return (
    <MyInput
      id={name}
      name={name}
      overrideClass='w-16 text-xxs md:h-6 text-center'
      type='text'
      value={value}
      onChange={e => handleChange(e.target.value)}
    />
  )

  //----------------------------------------------------------------------------------------------
  //  handleChange — passes on the typed text as a number, or '' when blank or not a number
  //  Params:  text — the input's text
  //----------------------------------------------------------------------------------------------
  function handleChange(text: string) {
    const numberValue = text === '' ? '' : Number(text)
    const filterValue = numberValue === '' || isNaN(numberValue) ? '' : numberValue
    setValue(filterValue)
  }
}
