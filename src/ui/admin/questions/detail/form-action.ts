'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Action — server action for the question detail form: parses formData with a Zod schema, runs the
//    form's Validate() for business rules, then INSERTs (new record) or UPDATEs (existing)
//    tqq_questions.
//
//    Parameters:
//      _prevState — previous StateSetup from useActionState (unused)
//      formData   — the submitted form fields
//
//    Returns:
//      a StateSetup — { errors?, message, databaseUpdated } ; databaseUpdated is true only
//      after a successful write
//
//  3) CHANGE HISTORY
//    2026-12-19 — subject (qq_sbid) read on the server before validation, for add and update,
//                 so validation can check the reference belongs to it; on update, a changed
//                 qq_rfid recounts rf_cntquestions for both the old and the new reference
//==============================================================================================

import { z } from 'zod'
import { table_fetch } from 'rs7-shared/table_fetch'
import { table_update } from 'rs7-shared/table_update'
import { table_write } from 'rs7-shared/table_write'
import Validate from '@/src/ui/admin/questions/detail/form-validate'
import { fetch_NextSeq } from '@/src/lib/tables/tableSpecific/fetch_NextSeq'
import { update_sb_cntquestions } from '@/src/lib/tables/tableSpecific/update_sb_cntquestions'
import { update_rf_cntquestions } from '@/src/lib/tables/tableSpecific/update_rf_cntquestions'
import { write_logging } from 'rs7-shared/write_logging'
import { fetch_OwnerSubject } from '@/src/lib/tables/tableSpecific/fetch_OwnerSubject'
// ----------------------------------------------------------------------
//  Update Setup
// ----------------------------------------------------------------------
//
//  Form Schema for validation
//
const FormSchemaSetup = z.object({
  qq_owner: z.string(),
  qq_subject: z.string(),
  qq_detail: z.string(),
  qq_help: z.string(),
  qq_rfid: z.string()
})
//
//  Errors and Messages
//
export type StateSetup = {
  errors?: {
    qq_detail?: string[]
    qq_rfid?: string[]
  }
  message?: string | null
  databaseUpdated?: boolean
}

const Setup = FormSchemaSetup

export async function Action(
  _prevState: StateSetup,
  formData: FormData
): Promise<StateSetup> {
  const functionName = 'Action_Maintdetail'
  //
  //  Validate form data
  //
  const validatedFields = Setup.safeParse({
    qq_owner: formData.get('qq_owner'),
    qq_subject: formData.get('qq_subject'),
    qq_detail: formData.get('qq_detail'),
    qq_rfid: formData.get('qq_rfid'),
    qq_help: formData.get('qq_help')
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

  const { qq_owner, qq_subject, qq_detail, qq_help } = validatedFields.data
  //
  //  Convert hidden fields value to numeric
  //
  const qq_qqidString = formData.get('qq_qqid') as string | 0
  const qq_qqid = Number(qq_qqidString)

  const qq_seqString = formData.get('qq_seq') as string | 0
  let qq_seq = Number(qq_seqString)

  const qq_rfidString = formData.get('qq_rfid') as string | 0
  const qq_rfid = Number(qq_rfidString)
  //
  //  The question's subject id, read here (not trusted from the form) for validation and add
  //
  const subjectRow = await fetch_OwnerSubject(qq_owner, qq_subject, functionName)
  if (!subjectRow) {
    return {
      errors: undefined,
      message: `Subject not found: ${qq_owner}/${qq_subject}`,
      databaseUpdated: false
    }
  }
  const qq_sbid: number = subjectRow.sb_sbid
  //
  // Validate fields
  //
  const Table = {
    qq_qqid: qq_qqid,
    qq_owner: qq_owner,
    qq_subject: qq_subject,
    qq_seq: qq_seq,
    qq_sbid: qq_sbid,
    qq_rfid: qq_rfid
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
    //  Update
    //
    if (qq_qqid !== 0) {
      //
      //  The question's current reference, to recount it if the reference changes
      //
      const currentResult = await table_fetch({
        caller: functionName,
        table: 'tqq_questions',
        columns: ['qq_rfid'],
        whereColumnValuePairs: [{ column: 'qq_qqid', value: qq_qqid }],
        skipCache: true
      })
      if (!currentResult.ok) throw new Error(currentResult.error ?? 'table_fetch failed')
      const qq_rfidPrev: number = currentResult.data?.[0]?.qq_rfid ?? qq_rfid
      //
      //  update parameters
      //
      const updateParams = {
        caller: functionName,
        table: 'tqq_questions',
        columnValuePairs: [
          { column: 'qq_detail', value: qq_detail },
          { column: 'qq_help', value: qq_help },
          { column: 'qq_rfid', value: qq_rfid }
        ],
        whereColumnValuePairs: [{ column: 'qq_qqid', value: qq_qqid }]
      }
      const updateResult = await table_update(updateParams)
      if (!updateResult.ok) throw new Error(updateResult.error ?? 'table_update failed')
      //
      //  Reference changed — recount questions on the old and the new reference
      //
      if (qq_rfidPrev !== qq_rfid) {
        await update_rf_cntquestions(qq_rfidPrev, functionName)
        await update_rf_cntquestions(qq_rfid, functionName)
      }
    }
    //
    //  Write
    //
    else {
      //
      //  Get next sequence if Add
      //
      qq_seq = await fetch_NextSeq(qq_owner, qq_subject, functionName)
      //
      //  Write Parameters
      //
      const writeParams = {
        caller: functionName,
        table: 'tqq_questions',
        columnValuePairs: [
          { column: 'qq_owner', value: qq_owner },
          { column: 'qq_subject', value: qq_subject },
          { column: 'qq_seq', value: qq_seq },
          { column: 'qq_detail', value: qq_detail },
          { column: 'qq_help', value: qq_help },
          { column: 'qq_sbid', value: qq_sbid },
          { column: 'qq_rfid', value: qq_rfid }
        ]
      }
      const writeResult = await table_write(writeParams)
      if (!writeResult.ok) throw new Error(writeResult.error ?? 'table_write failed')
      //
      //  update Questions counts in Subject
      //
      await update_sb_cntquestions(qq_sbid, functionName)
      //
      //  update Questions counts in Reference
      //
      await update_rf_cntquestions(qq_rfid, functionName)
    }
    return {
      message: `Database updated successfully.`,
      errors: undefined,
      databaseUpdated: true
    }
  } catch (error) {
    const errorMessage = 'Database Error: Failed to Update.'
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
