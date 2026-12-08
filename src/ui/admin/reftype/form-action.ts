'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Action — server action for the reftype form: parses formData with a Zod schema, runs the
//    form's Validate() for business rules, then INSERTs (new record) or UPDATEs (existing)
//    trt_reftype.
//
//    Parameters:
//      _prevState — previous StateSetup from useActionState (unused)
//      formData   — the submitted form fields
//
//    Returns:
//      a StateSetup — { errors?, message, databaseUpdated } ; databaseUpdated is true only
//      after a successful write
//==============================================================================================

import { z } from 'zod'
import { table_update } from 'rs7-shared/table_update'
import { table_write } from 'rs7-shared/table_write'
import Validate from '@/src/ui/admin/reftype/form-validate'
import { write_logging } from 'rs7-shared/write_logging'
// ----------------------------------------------------------------------
//  Update Setup
// ----------------------------------------------------------------------
//
//  Form Schema for validation
//
const FormSchemaSetup = z.object({
  rt_type: z.string(),
  rt_title: z.string()
})
//
//  Errors and Messages
//
export type StateSetup = {
  errors?: {
    rt_type?: string[]
    rt_title?: string[]
  }
  message?: string | null
  databaseUpdated?: boolean
}

const Setup = FormSchemaSetup

export async function Action(_prevState: StateSetup, formData: FormData): Promise<StateSetup> {
  const functionName = 'Action_Maintreftype'
  //
  //  Validate form data
  //
  const validatedFields = Setup.safeParse({
    rt_type: formData.get('rt_type'),
    rt_title: formData.get('rt_title')
  })
  //
  // If form validation fails, return errors early. Otherwise, continue.
  //
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid or missing fields'
    }
  }
  //
  // Unpack form data
  //
  const { rt_type, rt_title } = validatedFields.data
  //
  //  Convert hidden fields value to numeric
  //
  const rt_rtid = Number(formData.get('rt_rtid'))
  //
  // Validate fields
  //
  const Table = {
    rt_rtid: rt_rtid,
    rt_type: rt_type,
    rt_title: rt_title
  }
  const errorMessages = await Validate(Table)
  if (errorMessages.message) {
    return {
      errors: errorMessages.errors,
      message: errorMessages.message,
      databaseUpdated: false
    }
  }
  //
  // Update data into the database
  //
  try {
    //
    //  Write/Update
    //
    const updateParams = {
      caller: functionName,
      table: 'trt_reftype',
      columnValuePairs: [{ column: 'rt_title', value: rt_title }],
      whereColumnValuePairs: [{ column: 'rt_type', value: rt_type }]
    }
    const writeParams = {
      caller: functionName,
      table: 'trt_reftype',
      columnValuePairs: [
        { column: 'rt_type', value: rt_type },
        { column: 'rt_title', value: rt_title }
      ]
    }
    const writeResult = await (rt_rtid === 0 ? table_write(writeParams) : table_update(updateParams))
    if (!writeResult.ok) throw new Error(writeResult.error ?? 'table write failed')

    return {
      message: `Database updated successfully.`,
      errors: undefined,
      databaseUpdated: true
    }
    //
    //  Errors
    //
  } catch (error) {
    const errorMessage = 'Database Error: Failed to Update reftype.'
    write_logging({
      lg_caller: '',
      lg_functionname: functionName,
      lg_msg: `${errorMessage} ${(error as Error).message}`,
      lg_severity: 'E'
    })
    return {
      message: errorMessage,
      errors: undefined,
      databaseUpdated: false
    }
  }
}
