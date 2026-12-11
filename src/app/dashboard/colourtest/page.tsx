//==============================================================================================
//  1) DESCRIPTION
//    ColourTest — /dashboard/colourtest dev page: renders every LEVEL swatch with Read / Video
//    / Quiz button colours for visual checking.
//==============================================================================================

import { LEVELS, QUIZ_COLOR, VIDEO_COLOR, READ_COLOR } from '@/src/root/constants/colours'
import { MyButton } from 'rs7-shared/MyButton'

//
//  Swatch look (h-auto md:h-auto because MyButton defaults to h-6 md:h-8); the colour
//  constant is appended per swatch and supplies its own bg / hover:bg / text colour
//
const SWATCH_CLASS = 'w-full h-auto md:h-auto py-1 rounded text-xs font-semibold'

export default function ColourTest() {
  const buttonColours = [
    { label: 'Read',  overrideClass: `${SWATCH_CLASS} ${READ_COLOR}` },
    { label: 'Video', overrideClass: `${SWATCH_CLASS} ${VIDEO_COLOR}` },
    { label: 'Quiz',  overrideClass: `${SWATCH_CLASS} ${QUIZ_COLOR}` },
  ]

  return (
    <div className='p-8 space-y-6'>
      <h1 className='text-lg font-bold'>Colour test</h1>
      <div className='grid grid-cols-5 gap-4'>
        {LEVELS.map(level => (
          <div key={level.key} className={`p-3 rounded-lg ${level.color} space-y-2`}>
            <p className='text-xs font-bold'>{level.label}</p>
            {buttonColours.map(b => (
              <MyButton key={b.label} overrideClass={b.overrideClass}>
                {b.label}
              </MyButton>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
