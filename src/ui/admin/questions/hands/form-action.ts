'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Action — server action for the question hands form: parses formData with a Zod schema, runs the
//    form's Validate() for business rules, then INSERTs (new record) or UPDATEs (existing)
//    tqq_questions (qq_north/east/south/west).
//
//    Parameters:
//      _prevState — previous StateSetup from useActionState (unused)
//      formData   — the submitted form fields
//
//    Returns:
//      a StateSetup — { errors?, message, databaseUpdated } ; databaseUpdated is true only
//      after a successful write
//==============================================================================================

import { table_update } from 'rs7-shared/table_update'
import { write_logging } from 'rs7-shared/write_logging'
//
//  Errors and Messages
//
export type StateSetup = {
  message?: string | null
  errors: {
    NS?: string | null
    NH?: string | null
    ND?: string | null
    NC?: string | null
    ES?: string | null
    EH?: string | null
    ED?: string | null
    EC?: string | null
    SS?: string | null
    SH?: string | null
    SD?: string | null
    SC?: string | null
    WS?: string | null
    WH?: string | null
    WD?: string | null
    WC?: string | null
  }
  databaseUpdated?: boolean
}
//
//  hand names
//
const handb_name = [
  'NS',
  'NH',
  'ND',
  'NC',
  'ES',
  'EH',
  'ED',
  'EC',
  'SS',
  'SH',
  'SD',
  'SC',
  'WS',
  'WH',
  'WD',
  'WC'
]

export async function Action(_prevState: StateSetup, formData: FormData): Promise<StateSetup> {
  const functionName = 'Action_Mainthands'
  //
  // Retrieve values from formData and store them in an array
  //
  const values = handb_name.map(name => formData.get(name) as string | null)
  //
  // Initialize an errors object to accumulate any validation errors
  //
  const errors: StateSetup['errors'] = {
    NS: null,
    NH: null,
    ND: null,
    NC: null,
    ES: null,
    EH: null,
    ED: null,
    EC: null,
    SS: null,
    SH: null,
    SD: null,
    SC: null,
    WS: null,
    WH: null,
    WD: null,
    WC: null
  }
  //
  // initialise return values
  //
  let message = ''
  let databaseUpdated = false
  let ok = true
  //
  // Check for duplicate cards across hands
  //
  let availableSpades = 'AKQJT98765432'
  let availableHearts = 'AKQJT98765432'
  let availableDiamonds = 'AKQJT98765432'
  let availableClubs = 'AKQJT98765432'
  checkDuplicates()
  //
  // Check not too many cards
  //
  if (ok) checkCardCount()
  //
  //  Update message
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
  // Check for duplicates
  // ----------------------------------------------------------------------
  function checkDuplicates() {
    //
    // Step 3: Check each hand for available cards
    //
    handb_name.forEach((hand, index) => {
      const handValue = values[index] || ''
      const handCards = handValue.split('')
      //
      // Loop through cards of the current hand
      //
      handCards.forEach(card => {
        //
        //  Suit is the second character of hand (NS = North, Spades)
        //
        const suit = hand[1] as 'S' | 'H' | 'D' | 'C'
        //
        // Call the helper function to handle card availability and update the errors array
        //
        checkCardAvailability(suit, card, hand as keyof StateSetup['errors'], errors)
      })
    })
  }
  // ----------------------------------------------------------------------
  // check availability and update any duplicate errors
  // ----------------------------------------------------------------------
  function checkCardAvailability(
    suit: 'S' | 'H' | 'D' | 'C',
    card: string,
    hand: keyof StateSetup['errors'],
    errors: StateSetup['errors']
  ) {
    let availableCards: string
    //
    // Determine the available cards based on the suit
    //
    switch (suit) {
      case 'S':
        availableCards = availableSpades
        break
      case 'H':
        availableCards = availableHearts
        break
      case 'D':
        availableCards = availableDiamonds
        break
      case 'C':
        availableCards = availableClubs
        break
      default:
        return
    }
    //
    // Duplicates
    //
    if (!availableCards.includes(card)) {
      if (errors && errors[hand] === null) {
        errors[hand] = `Duplicates: ${card}`
      } else if (errors && errors[hand] !== null) {
        errors[hand] = `${errors[hand]} , ${card}`
      }
      message = 'Duplicates'
      ok = false
    } else {
      //
      // Remove the used card from the available set of cards
      //
      switch (suit) {
        case 'S':
          availableSpades = availableSpades.replace(card, '')
          break
        case 'H':
          availableHearts = availableHearts.replace(card, '')
          break
        case 'D':
          availableDiamonds = availableDiamonds.replace(card, '')
          break
        case 'C':
          availableClubs = availableClubs.replace(card, '')
          break
      }
    }
  }
  // ----------------------------------------------------------------------
  //  Check that no hand has more than 13 cards
  // ----------------------------------------------------------------------
  function checkCardCount() {
    //
    //  Hand ranges N,E,S,W
    //
    const handRanges = [
      { start: 0, end: 3 },
      { start: 4, end: 7 },
      { start: 8, end: 11 },
      { start: 12, end: 15 }
    ]
    //
    //  Process each hand
    //
    for (let i = 0; i < handRanges.length; i++) {
      const { start, end } = handRanges[i]
      //
      // Count cards for each hand within the specified range
      //
      let totalCardsForHand = 0
      for (let i = start; i <= end; i++) {
        const handValue = values[i] || ''
        totalCardsForHand += handValue.length
        //
        // Check if the total card count exceeds 13
        //
        if (totalCardsForHand > 13) {
          const handName = handb_name[i]
          errors[handName as keyof StateSetup['errors']] = `Too many cards in hand`
          ok = false
          break
        }
      }
    }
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
      const northString = formatHand(values[0], values[1], values[2], values[3])
      const eastString = formatHand(values[4], values[5], values[6], values[7])
      const southString = formatHand(values[8], values[9], values[10], values[11])
      const westString = formatHand(values[12], values[13], values[14], values[15])
      //
      //  update parameters
      //
      const updateParams = {
        caller: functionName,
        table: 'tqq_questions',
        columnValuePairs: [
          { column: 'qq_north', value: northString },
          { column: 'qq_east', value: eastString },
          { column: 'qq_south', value: southString },
          { column: 'qq_west', value: westString }
        ],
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
      write_logging({
        lg_caller: '',
        lg_functionname: functionName,
        lg_msg: `Database Error: Failed to Update. ${(error as Error).message}`,
        lg_severity: 'E'
      })
    }
  }
  // ----------------------------------------------------------------------
  //  Format Hand
  // ----------------------------------------------------------------------
  function formatHand(
    spades: string | null,
    hearts: string | null,
    diamonds: string | null,
    clubs: string | null
  ): string {
    //
    // Format each suit
    //
    const formattedSpades = formatSuit(spades)
    const formattedHearts = formatSuit(hearts)
    const formattedDiamonds = formatSuit(diamonds)
    const formattedClubs = formatSuit(clubs)
    //
    // Return the whole hand in the desired format, with commas between suits
    //
    const sqlString = `{${formattedSpades},${formattedHearts},${formattedDiamonds},${formattedClubs}}`
    return sqlString
    // --------------------------------------------------------------------
    //  formatSuit — 'n' when the suit is null/empty, otherwise the suit value
    // --------------------------------------------------------------------
    function formatSuit(suit: string | null): string {
      return suit === null || suit.length === 0 ? 'n' : suit
    }
  }
  // ----------------------------------------------------------------------
}
