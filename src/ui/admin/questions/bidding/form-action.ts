'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Action — server action for the question bidding form: parses formData with a Zod schema, runs the
//    form's Validate() for business rules, then INSERTs (new record) or UPDATEs (existing)
//    tqq_questions (bidding columns).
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
//    2026-12-20 — auction rules corrected: three passes end it only after a bid (four with no
//                 bid), up to three blanks at the start (dealer not North), X and XX only over
//                 the other side, nothing after ?
//==============================================================================================

import { table_update } from 'rs7-shared/table_update'
import { write_logging } from 'rs7-shared/write_logging'
import { BID_PASS } from '@/src/root/constants/constants_other'
//
//  Errors and Messages
//
export type StateSetup = {
  message?: string | null
  errors: {
    R1B1?: string | null
    R1B2?: string | null
    R1B3?: string | null
    R1B4?: string | null
    R2B1?: string | null
    R2B2?: string | null
    R2B3?: string | null
    R2B4?: string | null
    R3B1?: string | null
    R3B2?: string | null
    R3B3?: string | null
    R3B4?: string | null
    R4B1?: string | null
    R4B2?: string | null
    R4B3?: string | null
    R4B4?: string | null
    R5B1?: string | null
    R5B2?: string | null
    R5B3?: string | null
    R5B4?: string | null
    R6B1?: string | null
    R6B2?: string | null
    R6B3?: string | null
    R6B4?: string | null
    R7B1?: string | null
    R7B2?: string | null
    R7B3?: string | null
    R7B4?: string | null
  }
  databaseUpdated?: boolean
}
//
//  hand names
//
const bidding_names = [
  'R1B1',
  'R1B2',
  'R1B3',
  'R1B4',
  'R2B1',
  'R2B2',
  'R2B3',
  'R2B4',
  'R3B1',
  'R3B2',
  'R3B3',
  'R3B4',
  'R4B1',
  'R4B2',
  'R4B3',
  'R4B4',
  'R5B1',
  'R5B2',
  'R5B3',
  'R5B4',
  'R6B1',
  'R6B2',
  'R6B3',
  'R6B4',
  'R7B1',
  'R7B2',
  'R7B3',
  'R7B4'
]
//
// Valid Values
//
const VALIDVALUES = [
  '1C',
  '1D',
  '1H',
  '1S',
  '1NT',
  '2C',
  '2D',
  '2H',
  '2S',
  '2NT',
  '3C',
  '3D',
  '3H',
  '3S',
  '3NT',
  '4C',
  '4D',
  '4H',
  '4S',
  '4NT',
  '5C',
  '5D',
  '5H',
  '5S',
  '5NT',
  '6C',
  '6D',
  '6H',
  '6S',
  '6NT',
  '7C',
  '7D',
  '7H',
  '7S',
  '7NT'
]
//
// Auction rules (fixed by the laws of bridge)
//
const PASSES_TO_END_AFTER_BID = 3
const PASSES_TO_END_WITHOUT_BID = 4
const MAX_LEADING_BLANKS = 3

export async function Action(_prevState: StateSetup, formData: FormData): Promise<StateSetup> {
  const functionName = 'Action_MaintBidding'
  //
  // Retrieve values from formData and store them in an array
  //
  const values = bidding_names.map(name => formData.get(name) as string | null)
  //
  // Initialize an errors object to accumulate any validation errors
  //
  const errors: StateSetup['errors'] = {
    R1B1: null,
    R1B2: null,
    R1B3: null,
    R1B4: null,
    R2B1: null,
    R2B2: null,
    R2B3: null,
    R2B4: null,
    R3B1: null,
    R3B2: null,
    R3B3: null,
    R3B4: null,
    R4B1: null,
    R4B2: null,
    R4B3: null,
    R4B4: null,
    R5B1: null,
    R5B2: null,
    R5B3: null,
    R5B4: null,
    R6B1: null,
    R6B2: null,
    R6B3: null,
    R6B4: null,
    R7B1: null,
    R7B2: null,
    R7B3: null,
    R7B4: null
  }
  //
  // initialise return values
  //
  let message = ''
  let databaseUpdated = false
  let ok = true
  //
  //  Check values are valid
  //
  checkValidValues()
  //
  //  Update Database
  //
  if (ok) await updateDatabase()
  //
  //  return values
  //
  return {
    errors: errors,
    message: message,
    databaseUpdated: databaseUpdated
  }

  // ----------------------------------------------------------------------
  // Check for valid bidding
  // ----------------------------------------------------------------------
  function checkValidValues() {
    //
    // Auction so far
    //
    let highestValidIndex = -1
    let auctionStarted = false
    let blankFound = false
    let questionFound = false
    let consecutivePasses = 0
    //
    // Last call other than PASS (a bid, X or XX) and the seat position it was made from
    //
    let lastCall = ''
    let lastCallIndex = -1
    //
    //  Loop through all values
    //
    values.forEach((bid, index) => {
      //
      //  Get the bidding name
      //
      const biddingName = bidding_names[index] as keyof StateSetup['errors']
      //
      // Blanks before the first call mean the dealer is not North
      //
      if (!bid) {
        if (auctionStarted) blankFound = true
        return
      }
      //
      // The first call must be in the first round
      //
      if (!auctionStarted && index > MAX_LEADING_BLANKS) {
        setError(biddingName, 'Start in round 1', 'The bidding must start in round 1')
      }
      auctionStarted = true
      //
      // If an empty bid has been encountered, no further bids can be made
      //
      if (blankFound) {
        setError(biddingName, 'No further bids', 'Bids stopped after an empty bid')
        return
      }
      //
      // The question mark is the call being asked for, so nothing follows it
      //
      if (questionFound) {
        setError(biddingName, 'No bids after ?', 'The ? must be the last entry')
        return
      }
      //
      // Three passes end the auction once there is a bid, four when nobody has bid
      //
      const passesToEnd = lastCall === '' ? PASSES_TO_END_WITHOUT_BID : PASSES_TO_END_AFTER_BID
      if (consecutivePasses >= passesToEnd) {
        setError(biddingName, 'Auction is over', `Cannot bid after ${passesToEnd} consecutive passes`)
        return
      }
      //
      // Question mark and PASS
      //
      if (bid === '?') {
        questionFound = true
        return
      }
      if (bid === BID_PASS) {
        consecutivePasses++
        return
      }
      consecutivePasses = 0
      //
      // Seats alternate between the two sides, so an odd distance is the other side
      //
      const lastCallByOtherSide = lastCallIndex !== -1 && (index - lastCallIndex) % 2 === 1
      const lastCallIsBid = VALIDVALUES.includes(lastCall)
      //
      // X needs a bid by the other side, XX needs an X by the other side
      //
      if (bid === 'X' || bid === 'XX') {
        const allowed = bid === 'X' ? lastCallIsBid : lastCall === 'X'
        if (!allowed || !lastCallByOtherSide) {
          const reason = bid === 'X' ? 'No bid to double' : 'No X to redouble'
          setError(biddingName, reason, `${bid} is not allowed here`)
        }
        lastCall = bid
        lastCallIndex = index
        return
      }
      //
      // Check if the bid is in VALIDVALUES
      //
      const validIndex = VALIDVALUES.indexOf(bid)
      if (validIndex === -1) {
        setError(biddingName, 'Invalid bid', 'Invalid bids')
        return
      }
      lastCall = bid
      lastCallIndex = index
      //
      // Each bid must be higher than the one before
      //
      if (validIndex <= highestValidIndex) {
        setError(biddingName, 'Bid out of sequence', 'Bids out of sequence')
        return
      }
      //
      // Update the highest valid index
      //
      highestValidIndex = validIndex
    })
  }

  // ----------------------------------------------------------------------
  // setError — record an error against one entry and stop the update
  //   Params: biddingName — the entry; error — text under it; formMessage — text for the form
  // ----------------------------------------------------------------------
  function setError(biddingName: keyof StateSetup['errors'], error: string, formMessage: string): void {
    errors[biddingName] = error
    message = formMessage
    ok = false
  }

  // ----------------------------------------------------------------------
  // Update the database
  // ----------------------------------------------------------------------
  async function updateDatabase() {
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
      //  Create the hand strings
      //
      const rounds = []
      for (let i = 0; i < values.length; i += 4) {
        const round = values.slice(i, i + 4).map(bid => bid || 'N')
        if (round.some(bid => bid !== 'N')) {
          rounds.push(round)
        }
      }

      // Format the rounds as a string
      const qq_rounds = `{${rounds.map(round => `{${round.join(',')}}`).join(',')}}`
      //
      //  update parameters
      //
      const updateParams = {
        caller: functionName,
        table: 'tqq_questions',
        columnValuePairs: [{ column: 'qq_rounds', value: qq_rounds }],
        whereColumnValuePairs: [{ column: 'qq_qqid', value: qq_qqid }]
      }
      //
      //  Update the database
      //
      const updateResult = await table_update(updateParams)
      if (!updateResult.ok) throw new Error(updateResult.error ?? 'table_update failed')
      message = `Database updated successfully.`
      databaseUpdated = true
      //
      //  Errors
      //
    } catch (error) {
      ok = false
      message = 'Database Error: Failed to Update.'
      const errorMessage = 'Database Error: Failed to Update Bidding.'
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
  // ----------------------------------------------------------------------
}
