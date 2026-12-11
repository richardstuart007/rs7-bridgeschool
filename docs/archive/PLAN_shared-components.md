# PLAN_shared-components — rs7-bridgeschool

## Title
shared-components — replace raw native controls with rs7-shared components

## Replacements

| file:line | raw control now | replacement |
|---|---|---|
| src/ui/dashboard/dashboardMenu/NavTop.tsx:52 | `<button>` Bars3Icon, aria-label 'Open menu', `flex h-10 w-10 items-center justify-center rounded hover:bg-gray-100` | `MyButton` with `aria-label='Open menu'`, same onClick and icon, `overrideClass='h-10 md:h-10 w-10 px-0 md:px-0 rounded bg-transparent hover:bg-gray-100'` |
| src/ui/dashboard/dashboardMenu/NavTop.tsx:60 | `<button>` ArrowLeftIcon, aria-label 'Go back', same classes | `MyButton`, same treatment as above (`aria-label='Go back'`) |
| src/ui/dashboard/SubjectSection.tsx:37 | `<button>` collapse toggle (chevron then h2 label), own `isOpen` state | `MyBox` collapsible: `title={level.label}`, `collapsible`, `defaultOpen` (true); `className='p-0 md:p-0 mb-0 border-0'` (removes MyBox's border/padding/margin); `titleClass` = the current h2 classes; `toggleButtonClass='flex flex-row-reverse justify-end items-center gap-1 mb-2 w-full text-left'` (puts the chevron left of the label, as now). Local `isOpen` state and the ChevronDownIcon import are removed — MyBox owns them |
| src/app/dashboard/colourtest/page.tsx:24 | `<button>` colour swatches (no onClick) | `MyButton` (user decision, 2026-12-11), `overrideClass` = `w-full h-auto md:h-auto py-1 rounded text-xs font-semibold` + the colour constant. Every colour constant carries its own `hover:bg-*`, so MyButton's blue hover is replaced. The full class per swatch is built in the `buttonColours` array, not in the JSX |

### Notes on the choices
- **MyButton overrides:** `h-10 md:h-10` (MyButton defaults to `h-6 md:h-8`, so both are needed); `px-0 md:px-0` so the 40px box isn't padded; `bg-transparent` / `hover:bg-gray-100` replace MyButton's blue. Icons keep their own `text-gray-700`. MyButton adds three things the raw button didn't have: `cursor-pointer`, a blue outline on keyboard focus (`focus-visible`), and `transition-colors` on hover.
- **SubjectSection — MyBox, not MyButton:** MyBox's collapsible mode is the shared component built for this (toggle button + chevron that rotates `rotate-0` / `-rotate-90`, the same chevron classes as now, open by default). With the overrides above it matches the current look. MyButton would need its blue background, height, padding, rounding and `justify-center` all overridden. Two small differences: the label becomes an `<h3>` instead of `<h2>` (MyBox renders h3; looks the same because the classes are explicit), and the toggle gets `type='button'`.

## Plan
- [x] 1) #plan — this file, with the replacement table
- [x] 2) STOP: ask the user whether the colourtest page stays as it is (a deliberate test page) or becomes MyButton — answer: becomes MyButton
- [x] 3) Make the changes in the table. Behaviour and look stay the same; only the control changes
- [x] 4) npx tsc --noEmit — must be clean
- [ ] 5) STOP: user tests (top nav menu and back at desktop and mobile width; subject sections open/close) and reports the result
- [x] 6) STOP: wait for the user to type #commit — committed eb3a8c4 (v2.1.18)

User update (2026-12-11): rs7-shared is not changing and gets no new components. This plan only uses existing MyButton/MyBox, so no step was affected and no #reinstall is needed.

## Changes
### src/ui/dashboard/dashboardMenu/NavTop.tsx
- 'Open menu' and 'Go back' raw `<button>`s → `MyButton`; same onClick, aria-label and icon
- New local const `NAV_ICON_BUTTON_CLASS` = 'h-10 md:h-10 w-10 px-0 md:px-0 rounded bg-transparent hover:bg-gray-100' (shared by both buttons; the md: variants are needed to beat MyButton's h-6 md:h-8 / px-1 md:px-2)
- MyButton adds cursor-pointer, a focus-visible outline and transition-colors, which the raw buttons didn't have

### src/ui/dashboard/SubjectSection.tsx
- The toggle `<button>` + local `isOpen` state + wrapper `<div>` → `MyBox` collapsible (title = level.label, defaultOpen); MyBox owns the open state and the rotating chevron (same chevron classes as before)
- New local consts: `SECTION_BOX_CLASS` 'p-0 md:p-0 mb-0 border-0' (removes MyBox's border/padding/margin), `SECTION_TITLE_CLASS` (the old h2 classes), `SECTION_TOGGLE_CLASS` 'flex flex-row-reverse justify-end items-center gap-1 mb-2 w-full text-left' (chevron left of the label, as before)
- Removed `useState` and `ChevronDownIcon` imports. Label is now an `<h3>` (MyBox's), not `<h2>`
- Inner content left at its old indentation, so the diff shows only the wrapper change (npm run prettier will re-indent)

### src/app/dashboard/colourtest/page.tsx
- Swatch `<button>`s → `MyButton` (user decision). New local const `SWATCH_CLASS` 'w-full h-auto md:h-auto py-1 rounded text-xs font-semibold'; each `buttonColours` entry now holds its full `overrideClass` (SWATCH_CLASS + colour constant), so the JSX does no string building. The colour constants carry their own hover:bg, replacing MyButton's blue hover

### Verification
- npx tsc --noEmit: clean

## Testing
- [ ] Desktop width: the dashboard top bar hamburger looks as before (40px, grey on hover) and opens the menu drawer; Escape still closes it
- [ ] Desktop width: on a sub-page (e.g. /dashboard/history) the back arrow shows, looks as before, and goes to the right page
- [ ] Mobile width (DevTools device mode): the hamburger and back arrow are still 40px squares, not shrunk, and both work
- [ ] Dashboard home: each level section starts open, with the chevron to the LEFT of the label, no border or extra padding around the section, same spacing between sections
- [ ] Click a level label: the section collapses (chevron turns sideways); click again: it reopens
- [ ] /dashboard/colourtest: the Read / Video / Quiz swatches show the same colours and size as before, and darken on hover (not blue)
