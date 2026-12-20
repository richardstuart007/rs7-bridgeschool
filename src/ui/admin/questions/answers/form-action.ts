'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Action — server action for the question answers form: parses formData with a Zod schema, runs the
//    form's Validate() for business rules, then INSERTs (new record) or UPDATEs (existing)
//    tqq_questions (qq_ans / qq_points).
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
//    2026-12-19 — qq_ans passed to table_update as an array; as '{a,b}' text, an answer
//                 containing a comma was split into two answers
//    2026-12-20 — the same answer twice is refused (capitals and outer spaces ignored); an
//                 answer that is only the word pass is saved as PASS
//==============================================================================================

import { z } from 'zod'
import { table_update } from 'rs7-shared/table_update'
import { write_logging } from 'rs7-shared/write_logging'
import { BID_PASS } from '@/src/root/constants/constants_other'
// ----------------------------------------------------------------------
//  Update Setup
// ----------------------------------------------------------------------
//
//  Form Schema for validation
//
const FormSchemaSetup = z.object({
  qq_ans: z.array(z.string()),
  qq_points: z.array(z.string())
})
//
//  Errors and Messages
//
export type StateSetup = {
  errors?: {
    qq_ans?: string[]
    qq_points?: string[]
  }
  message?: string | null
  databaseUpdated?: boolean
}

const Setup = FormSchemaSetup

export async function Action(_prevState: StateSetup, formData: FormData): Promise<StateSetup> {
  const functionName = 'Action_MaintAnswers'
  //
  // Populate qq_ans and qq_points arrays
  //
  const qq_ans: string[] = []
  const qq_points: string[] = []
  for (let i = 0; formData.has(`qq_ans${i}`) || formData.has(`qq_points${i}`); i++) {
    const answer = (formData.get(`qq_ans${i}`) as string) || ''
    const isPass = answer.trim().toUpperCase() === BID_PASS
    qq_ans.push(isPass ? BID_PASS : answer)
    qq_points.push((formData.get(`qq_points${i}`) as string) || '0')
  }
  const validatedFields = Setup.safeParse({ qq_ans, qq_points })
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
  // Initialize an errors object to accumulate any validation errors
  //
  let errors: StateSetup['errors'] = {}
  //
  // Ensure no `qq_ans` entry exists if the previous entry is empty
  //
  for (let i = 1; i < qq_ans.length; i++) {
    if (qq_ans[i] && !qq_ans[i - 1]) {
      errors.qq_ans = errors.qq_ans || []
      errors.qq_ans.push(`Answer at index ${i} requires the previous answer to be filled.`)
    }
  }
  //
  // Ensure there are at least two valid `qq_ans` entries
  //
  const validAnswersCount = qq_ans.filter(answer => answer.trim()).length
  if (validAnswersCount < 2) {
    errors.qq_ans = errors.qq_ans || []
    errors.qq_ans.push('At least two answers are required.')
  }
  //
  // Refuse the same answer twice, ignoring capitals and leading or trailing spaces
  //
  const answersSeen = new Set<string>()
  const answersReported = new Set<string>()
  for (const answer of qq_ans) {
    const answerKey = answer.trim().toUpperCase()
    if (answerKey === '') continue
    if (answersSeen.has(answerKey) && !answersReported.has(answerKey)) {
      errors.qq_ans = errors.qq_ans || []
      errors.qq_ans.push(`Duplicate answer: ${answer.trim()}`)
      answersReported.add(answerKey)
    }
    answersSeen.add(answerKey)
  }
  //
  // Return validation errors if any exist
  //
  if (Object.keys(errors).length > 0) {
    return {
      errors,
      message: 'Validation failed.'
    }
  }
  //
  //  Convert hidden fields value to numeric
  //
  const qq_qqidString = formData.get('qq_qqid') as string | 0
  const qq_qqid = Number(qq_qqidString)
  //
  // Update data into the database
  //
  try {
    //
    // Create pairs of qq_ans and qq_points where qq_ans is non-empty
    //
    const validPairs = qq_ans
      .map((qq_ansValue, index) => ({ qq_ansValue, qq_pointsValue: qq_points[index] }))
      .filter(pair => pair.qq_ansValue !== '')
    //
    // Extract the valid qq_ans and qq_points values
    //
    const validqq_ans = validPairs.map(pair => pair.qq_ansValue)
    const validqq_points = validPairs.map(pair => {
      const strippedValue = pair.qq_pointsValue.replace(/^0+/, '')
      return strippedValue === '' ? '0' : strippedValue
    })
    //
    // Points as array text (digits only). Answers are passed as the array itself, so the
    // database driver quotes commas, quotes and braces inside an answer
    //
    const qq_pointsValue = `{${validqq_points.join(',')}}`
    //
    //  Update database
    //
    const updateParams = {
      caller: functionName,
      table: 'tqq_questions',
      columnValuePairs: [
        { column: 'qq_ans', value: validqq_ans },
        { column: 'qq_points', value: qq_pointsValue }
      ],
      whereColumnValuePairs: [{ column: 'qq_qqid', value: qq_qqid }]
    }
    const updateResult = await table_update(updateParams)
    if (!updateResult.ok) throw new Error(updateResult.error ?? 'table_update failed')

    return {
      message: `Database updated successfully.`,
      errors: undefined,
      databaseUpdated: true
    }
    //
    //  Errors
    //
  } catch (error) {
    const errorMessage = 'Database Error: Failed to Update Questions.'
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
