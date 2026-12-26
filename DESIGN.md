# RailBuild Pro design

## Concept
Every page is a station: its name stands on a yellow board, in Hindi and English, as on an Indian
platform. Every project is a line of track, laid as far as the work has got and crossed by today.
The theme is light because workers read it outdoors, on a phone, in sunlight.

## The line (`components/ui/TrackLine.tsx`)
- Rails and sleepers = work done (`progressPercent`). Dashes = still to lay. Black bar = the railhead.
- The yellow "Today" plate marks how much of the planned time has gone (`timeElapsed`).
- The stretch between the two is red when behind, green when ahead. The words come from `schedule()`,
  which assumes work is spread evenly over the planned dates; that is why it says "about".
- Dashboard: all running projects on one calendar, after a control office chart, with one today line.
  Projects and Reports: each project on its own full width. `Track` is the bare line used by both.
- Furthest behind comes first (`byNeed`).

## Tokens (`tailwind.config.js`)
| Name | Value | Use |
|---|---|---|
| `board` | #FFD100 | where you are and when it is: name board, active page, today, invite code. Never a button |
| `ink` | #15191B | text, primary buttons, rails, heavy rules |
| `ground` / `sheet` / `rule` | #E9EDEC / #FFFFFF / #C3CBCB | page, paper, hairline |
| `muted` | #4A5558 | second line of text |
| `stop` / `caution` / `proceed` | #B3201B / #835000 / #0B6E3A | text that needs action, needs watching, is fine |

Lamps use brighter values because they sit on black. Text keeps 4.5:1 on `ground` and `sheet`.
Corners are 3px. Hairline 1px, section rule 2px, board edge 3px. No shadows, gradients or glass.

## Type
Anek Devanagari (Ek Type, Mumbai), self-hosted: 400 text, 600 names and labels, 800 boards and big
figures. One family sets both scripts. Figures are tabular. Smallest size 13px; form fields 16px so
iPhones do not zoom. `index.css` declares the faces itself to centre capitals in their line.

## Rules
1. A page opens with a sentence of facts (`PageBar`), then its actions. No KPI cards.
2. Status is a signal head plus its word (`Status`, `STATUS` in `utils`). Never colour alone, never a pill.
   Dark lamps mean nothing is moving: to do, done, completed.
3. Red is only for something a person must act on.
4. Data is a table on a desk and stacks into slips on a phone (`.data`). One markup for both.
5. One dialog (`Dialog`): `side` for details, `centre` for forms and questions, a bottom sheet on phones.
   Render it only while open. `submit` makes it a form that shows its own errors.
6. An open item lives in the URL (`?open=id`), so alerts link to it and Back closes it.
7. Touch targets are at least 44px. Focus is a 3px ink ring with yellow inside.
8. Sentence case, short plain words, no emoji. Never show a figure the data does not hold.
9. Hide actions a role cannot do (`useCan`, which follows `firestore.rules`).

## Motion
Each movement shows one thing that happens on a railway, at most one is memorable, and none delays a
tap. It lives in the last block of `src/index.css`, inside `screen and (prefers-reduced-motion:
no-preference)`; everything outside that block is the finished state, which is also what prints.

| What happens | When | Values |
|---|---|---|
| Track is laid (`.laying`) | dashboard, once each time the app opens | sleepers 460ms `steps(14, start)`; rails and railhead 440ms linear, 60ms later; gap to Today 180ms ease-out at 500ms; run past target 100ms at 680ms; 25ms between lines, at most 4. All done by 880ms |
| Name board comes down on its second post | first sign-in screen, with the same track laying | 380ms, from -2.5deg |
| Railhead, gap and stock gauge move | their figure changes while on screen | 300ms `cubic-bezier(.4, 0, .2, 1)` |
| Signal changes aspect | a status changes while on screen | old lamp out 90ms, then new lamp 120ms |
| Train runs to the next stop; phone tab fills | page changes | 160ms `cubic-bezier(.4, 0, .2, 1)`; 130ms ease-out |
| Drawer is pulled from its edge | sheet or side panel opens | 200ms `cubic-bezier(.2, .8, .2, 1)`; backdrop 150ms; centre form fades 110ms |
| Card is shunted to its new column | task panel closes after a move | 260ms `cubic-bezier(.4, 0, .2, 1)` |
| Tick is stamped | a safety check is ticked | 110ms, from 1.5 times its size |
| Button goes down 2px | pressed | at once, back in 70ms |

- Only `transform`, `opacity` and `clip-path` move. Clip the track, never scale it: sleepers do not stretch.
- Nothing plays on first render except the first two rows. No scroll reveals, no page transitions, no
  loops except a loading spinner. Closing is instant, so the page can be used at once.
- Movement started from code asks `motionOk()` first. `useFirstRun` keeps a one-time movement one-time.
