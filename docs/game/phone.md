# The phone

![A phone screen: a village with corn, a person at the gate asking whether to fence before harvest, two answers, and a round pad for the thumb](pictures/4-on-a-phone.png)

The game is a web page first and may be a phone app later. This page is what to do now so that later is easy, and what
not to do now because it would shut the door. Numbers are guesses unless marked **measured**. "To check" marks something
about phones or stores that should be looked up again before anyone relies on it.

## What helps already

- The world is worked out from its seed and its log, with no clock in the rules. So a phone needs no server to play, and
  it can work out next week today.
- The picture is already sized to the phone's own pixels, up to three times (`src/TheGenesis.tsx:226`).
- `claude/genesis-valley` runs on a phone-sized screen with buttons 44 high. `claude/genesis-founder-walk` has a thumb
  pad, an act button and room for the notch.

## Touch

- **One thumb does everything.** Tap the ground and your person walks there. Tap a person, a house or a sign and a card
  comes up from the bottom. Drag moves the map. Two fingers zoom, and plus and minus buttons do the same.
- The thumb pad stays as a choice for people who like it, on either side. It is never needed.
- **Nothing depends on hover** or on a right click, a double tap or a long press. Those may be shortcuts only.
- **Targets are at least 48 by 48**, with 8 between them. People on the map are 15 by 22 art pixels, too small for a
  thumb, so a tap picks the nearest within 24 and shows the name before anything is ordered.
- Orders that cannot be taken back ask once, in the card, away from where the thumb just was.

What must change from today's page: buttons are 32 high, 40 on a phone (`src/TheGenesis.tsx:1821`, `:2179`); only one
finger is followed (`:1320`), so there is no pinch; and an up-and-down drag scrolls the page (`:1781`), which suits the
homepage but not a full-screen game.

## Screens and reading

- Lay out for 320 wide and up, upright first. Sideways puts the card at the side. Nothing assumes one shape.
- Ask for the whole screen (`viewport-fit=cover`) and keep buttons and text inside the safe areas: notch, corners and
  the bar at the bottom. The map may run under them. Use the changing screen height, not the full one, or a browser's
  own bar covers the bottom row.
- Text is 16 at least, 13 for small labels, and grows with the phone's own text setting. Today some labels are under 10
  (`src/TheGenesis.tsx:1844`, `:1990`). Words are page text over the map, never painted into it, so they can grow, be
  read aloud and be put into another language.
- No meaning by colour alone. Respect "less motion", as the homepage does (`src/TheGenesis.tsx:563`).

## Battery

The rules cost little. Drawing costs nearly everything, so draw less.

| When | Frames a second |
| --- | --- |
| You are dragging, or walking about | 60 |
| Town in view, people moving | 30 |
| Nothing touched for a minute, or the phone is saving power | 15 |
| Paused, or a card covers the map, or the country view at rest | only when something changes |
| Page hidden or phone locked | 0 |

- When the page is hidden: stop drawing, stop every timer, save, and note the time. Nothing runs in the background and
  nothing needs to. On return, write one `away` entry and catch up. Today's page has no code for being hidden: the
  browser rests its frames for it, but the "less motion" timer goes on (`src/TheGenesis.tsx:1293`).
- If frames run late for some seconds, drop a step: first sharpness from three times to two, then the glows, then 30 to
  20 frames. Reasons and measurements are in the drawing section.
- Catching up is done in slices with the last picture on screen, so a long absence never looks like a crash.

## Playing with no network

- Everything the game needs is in the build: code, words, art, sound. No fonts, scripts or counters from elsewhere. The
  engine is 92 KB zipped (**measured**), so all of it can be kept on the device.
- A **web app manifest** (name, icons, colours, full screen) lets people put it on the home screen. A **service worker**
  keeps the files and opens the game with no signal.
- An update waits until the game is next opened. It never swaps the rules under an open world. The save says which
  version of the rules it was made with, and the change of version is an entry in the log.
- The save lives in IndexedDB, not in the address or in localStorage. Write the new copy, check it, then let the old one
  go. Keep the last three.
- Browsers may throw storage away. Safari has cleared it after seven days without a visit, with home screen apps counted
  separately (to check). Seven days away is an ordinary week here. So ask the browser for lasting storage, suggest the
  home screen early, and offer a file.

## Notices

A notice is for a town in trouble, and for nothing else by default.

- **How:** the game works out the coming week with no new orders, finds the signs in it, turns each day into a real
  hour, and books the notices with the phone. No server is involved.
- **When:** always as if you closed the game now. The week is worked out and booked again soon after each order, and
  every few minutes of play, **not on closing**: a phone may give a closing app no time at all. While the game is open
  its own notices are not shown.
- **How many:** iOS keeps at most 64 waiting for one app (developers and Apple's forum agree; which ones it drops is to
  check). One a day for a week is seven. Two signs on one day share a notice.
- **After the week** the slow pace begins and no new danger starts, so nothing more is booked but, if you allow it, one
  line at the end: the valley has slowed down and is waiting.
- **Quiet hours** are ten at night to eight in the morning, and yours to change. A notice in them moves to the morning.
  A sign shows a full real day ahead, so at least fourteen hours are left in the morning.
- **Words:** which town, what is coming, how long there is, whether it will hold: "Smoke near Ashford. A raid in about
  a day. It may be hurt." Never "we miss you", no red number on the icon.
- Ask for permission at the first sign of danger, when the reason is plain. Playing without notices loses nothing but
  the warning, since the rules for being away are the same.
- **On the web** there is no dependable way to book a notice for later without a server. Chrome tried one and has not
  shipped it (to check). So notices come with the app. The web page shows the coming signs when you leave.

**An order given on another device** makes the first device's notices out of date, and it cannot know. Three answers:

1. Every notice says what was known: "when this phone last looked".
2. Tapping it opens the world as it is now, and books again.
3. Once a service keeps the log, it may send the other device a silent nudge to fetch and book again. Phones do not
   promise to deliver those, so 1 and 2 stay.

## One world on two devices

**Now:** the world is on the device. You can save it to a file and open a file: header, latest full copy, log.
**Later:** a small service keeps the log. It does not run the rules. A device sends entries it has added since the last
number both know, and fetches the rest.

Two devices may both play while apart. Two logs from one point cannot be shuffled together: an order made in one world
may name a person who was never born in the other. So:

- If only one side gave orders, that side goes on, and one line says so. Waiting is not playing.
- If both gave orders, you are asked, with both shown: when it was last played, the year, the people, the towns. "Phone:
  year 14, 96 people, 3 towns. Laptop: year 13, 88 people, 4 towns."
- The one you pick goes on. **The other is kept whole**, as a copy you can open or save to a file, until you delete it.
- Nothing is chosen for you by which clock is later, since clocks can be wrong. The log you keep brings its own `away`
  entries, and the other's are not added, so no time is counted twice.
- To make it rare: fetch before opening when there is a network, send after each order, and say so plainly when the
  other device was the last to play and this one is offline.

## What an app in the stores would take

- **A thin wrapper** round the same web build, with files inside it, not a page loaded from the web. It adds four
  things: booked notices, a save in the app's own folder, sharing a file, and a light tap in the hand.
- **Accounts** with Apple and Google, both paid (fees to check), and for Apple a Mac or a hired one to build on.
- **Papers:** icons, a few screenshots, a description, a support address, an age rating (there is fighting and death,
  drawn small and without blood), and the privacy form. With no service and no counters it says "nothing collected",
  which is worth keeping true. A service that keeps saves needs a policy and a way to delete them.
- **Review.** Apple turns down apps that are only a website in a box (guideline 4.2). Working offline, booked notices
  and a full-screen game are the answer, but it is not certain. Allow for a refusal or two. Google may ask a new
  personal account for a round of outside testers first (to check).
- **Real devices:** one small old iPhone, one new one, one cheap Android and one tablet. Look at memory after an hour,
  heat, battery, a call coming in, a locked screen, a changed clock, a full disk, large text and a screen reader.

## What must not be done now

| Do not | Because |
| --- | --- |
| Read a clock, or random numbers from the system, in the rules | The week ahead could not be worked out, so no notices |
| Need a server to open, play or catch up | No playing offline, and a bill that never ends |
| Use sines, square roots or fractions in the rules | Two devices may differ in the last digit, and one log becomes two worlds |
| Let the rules read a land straight from `generateMap` | It uses them on 61 lines of `src/gen.ts`. Write what the rules need of a land into the save, once, as whole numbers |
| Count on work in the background, or on time at closing | Phones stop both. Save after every order |
| Put the save in the address, as `?log=` does | A long game does not fit |
| Change old log entries, or give them no version, device or number | Old saves break, and two devices cannot be compared |
| Put anything on hover, keys or a right click alone | A thumb has none of them |
| Paint words into the canvas, or fix their size | They cannot grow, be read aloud or be translated |
| Hold every land in full | Nine lands took 203 MB (**measured**), and a phone closes apps that take too much |
| Paint at full speed whenever the page is open | A warm phone and an empty battery |
| Load fonts, scripts, art or counters from elsewhere | Breaks offline, and complicates the privacy form and review |
| Tie the game to page addresses, browser windows or the host page's styles | The wrapper has none of them. Keep saving, notices, sharing and time behind one small interface |
| Reward opening at set hours, or count days in a row | It turns a notice into nagging, and the world is meant to wait for you |
