# The phone

The game is played on an Android phone, held upright, with one thumb. The app is a thin shell that carries this same web page and fetches newer ones. This page says
what the page must give the app, and what must not be done on the way there. Numbers are guesses unless marked **measured**. "To check" means: look it up again before relying on it.

## 1. The app and the page

**The app** is on `claude/genesis-phone-app`: one full-screen web view, the page it was shipped with, and a small bridge. It has no rules of the game in it.

| The web side gives | How |
| --- | --- |
| The game as **one HTML file** that asks the network for nothing | `scripts/game/one-page.mjs`: code, words, art and sound inside, 40 MB at most, `/speed` in it |
| What the app fetches | `node scripts/phone-build.mjs <page.html> --version 2 --news "One plain line." --out <folder>` writes the page under its version's name, and `latest.json`, which says what it is |
| Everything of the machine | `connectPhone()` from `src/phone-bridge.ts`, the same in a browser. Nothing else in the page touches storage or the network. The one clock is in `page/clock.ts` |
| To hide, show and go back as any web page does | Section 2 |

**`started()`** after the first frame that is drawn, and not before. A version that has not said so within twenty seconds on screen is dropped, and the last good one comes back.

**A new version** is found, fetched and put in place by the app alone. The page looks for none. When the app is about to change versions because it was asked to, it says so through `onLeaving`, and the page has two seconds to `pack` and save.
**Never under an open world by itself.** An older version cannot open a save written by newer rules (`why: 'newer'`): then the page takes the newest of `others` that it can open. `rules` in the save has the version of every part.

**Old saves open.** Always, in every later version: that is what `format`, `rules` and each part's `upgrade` are for, and [testing](testing.md) keeps a save of every released version. "Damaged" and "newer" are
said in plain words, with a way to save the file. A save that will not open is never deleted.

## 2. Saving, hiding, going back

| | In the app | In a browser |
| --- | --- | --- |
| `save(name, text)` | A file of its own for each name, checked, with the one before it kept. It resolves when the text is safely on disk | The browser's own database |
| `load(name)` | The newest whole text, `older` when it had to take the one before, and up to three `others` from other versions | The text |
| A report | The app asks through `onHandover`: `log` is the small text, `state` the newest copy and the numbers of `/speed` | The same two as a download, from the menu |

A world is a few texts: a small one written every few seconds, and three copies that take turns. A copy is 33 to 35 KB with two people and 1.7 MB with 5,000 (**measured**). Every further land adds about 28 KB. Ten hours of log are 76 to 128 KB, and 472 KB for a thumb that is never still (**measured** in the first trial).
Clearing the app's data or removing it takes the worlds with it, so the phone's own backup is left on (to check, with its size limit).

**The back button** takes away the topmost thing: a card, then a whole-screen panel, then the look at another land. With nothing open it leaves the app. It never undoes something done in the valley and never asks "are you sure".
The page does it with the browser's own history. Opening the first of these calls `history.pushState` once, with the address unchanged. On `popstate` the page closes the topmost thing, and if something is still open it pushes again. Closing the last one by hand calls `history.back()`, and that one `popstate` is let pass. The shell sends its back button to the web view's own "go back" while there is something to go back to, and otherwise leaves. So a browser's back button does the same.

**Being hidden** (a call, the lock, another app): the page listens to `visibilitychange` on the document, and to `pagehide` as a second chance; the app pauses and resumes its web view, which is what sends them (to check). On hidden: stop drawing, stop every timer and sound, `put` and `pack`, set `closedAt`, as with every small text, and `save`. It must be done within 100 ms, because the phone may end the app at any moment afterwards without a word. Saving every 5 seconds and after every act is what really protects the world. In a browser a page that is being closed does not get an answer from its database any more, so there the small text goes at once to `localStorage` as well (`parting` in `session.ts`); at the next start it is taken if it is further on than the one in the database, and then thrown away. Nothing runs while hidden.
On visible, `awayHours(t, closedAt, now)` says what to do, and opening the app afresh goes the same way. 0 hours, under 20 minutes: the same moment goes on, with the same person. More: one `world/away` by `u0` in the log, lived a day at a time between frames with `awayBegin`, `awayOn` and `awayEnd` behind the last picture. Then `pack` and `save`, `world/be` for whoever it was, and the one account of what happened. While an absence is being lived nothing is stored and `closedAt` stays as it was, so if it is hidden again halfway, it is lived from the beginning the next time.

**No network:** everything works, for ever. Nobody signs in. The only thing missing is a newer version.

## 3. One thumb

- **Everything can be done by tapping.** A tap on the ground walks there. A tap on a person or a thing opens its card from the bottom. The act button and its one line are at the bottom right.
- **Holding** the lower left third walks by heading. It can be changed to the right, and then the act button is at the left. It is never needed.
- Dragging elsewhere moves the view; it comes back to whoever is being controlled at the next step. Two fingers zoom, and so does one button that goes out to the whole land and back. In the wide view a tap on a town, a place or a banner goes there.
- Nothing needs a second finger, hovering, a double tap or a long press.
- **Sizes:** targets at least 48 by 48 with 8 between. A person is about 15 by 24 art pixels, too small for a thumb, so a tap takes the nearest within 24 pixels and shows the name first.
- What matters sits in the lower half. No button is under the thumb that walks, nor within 24 pixels of the side edges, where a swipe is the phone's own "back".
- What cannot be taken back (turning somebody away, leaving a town) asks once, in the card, with the yes away from where the thumb just was.

## 4. The screen

- Laid out for 320 wide and up, upright first. Lying down or on a desk, the card goes to the side. Buttons and words keep inside the safe areas; the land may run under them.
- Words are 16 at least, 13 for small labels, and grow with the phone's own setting up to twice. They are page text and never painted into the picture.
- Nothing is said by colour alone. "Less motion" is respected. At night on a dimmed screen the edge of the light can still be seen.
- A person has to stand out at arm's length: at least 30 pixels of screen high at the ordinary zoom.

## 5. Battery and warmth

The rules cost little: a copy and a minute of play open in one to two tenths of a second on an ordinary phone, a guess from 87 and 229 ms with a processor slowed four and six times (**measured**, one run each). A day of a long absence takes a second here with 5,000 people (**measured**), several times that on a phone, so it is shown passing. Drawing is what costs: the numbers for crowds are in [the floor](parts/floor.md), section 6.

| When | Frames a second |
| --- | --- |
| Walking, or dragging the view | 60, or 30 where the phone cannot hold it |
| People at work, nothing touched | 30 |
| Nothing touched for a minute, or the phone is saving power | 15 |
| A panel covers the land | Only when something changes |
| Hidden or locked | 0 |

The world keeps 20 ticks a second whatever the frames do, but for the night with everybody asleep: then 840 a second, however many frames that is. If frames run late for 3 seconds, drop in this order: the number drawn in full, down to 25, the glow of the lights, sharpness from two to one, then 30 frames to 20. Two canvas pixels to a CSS pixel is the most there ever is. The edge of the light is never dropped.
Only the land in view is held as a picture; nine lands took 203 MB (**measured** earlier), and a phone ends apps that take too much. One hour of play should cost under 10% of a battery and leave the phone no warmer than a video does. That can only be found out on a real one.

## 6. To try on real phones

A cheap Android and a newer one: every entry of `/speed`, first of all, and what it says about `FULL_PEOPLE`; an hour of play for heat, memory and battery; a call; the lock; the app ended by the phone while hidden; a clock set a year on and back; a full disk; flight mode; the largest words; a new version while a world is open; a download cut off halfway; a save from every earlier version; the back button on every panel.

## 7. What must not be done

| Do not | Because |
| --- | --- |
| Read a clock or the system's chance in the rules | One log would no longer be one world |
| Need a server to open, play or come back | No playing without a network |
| Load fonts, scripts, art or counters from elsewhere | The same, and what is played is nobody else's business |
| Change files under an open world | Old rules and new ones in one minute of the log |
| Count on time when closing, or on work while hidden | The phone stops both |
| Put the save in the address or in `localStorage` | It does not fit, and is thrown away sooner |
| Tie the page to its address, to browser windows or to the look of a page round it | The shell has none of these |
| Put rules or words of the game into the shell | They could not be changed by fetching a new build |
| Give the page more of the phone than `PhoneBridge` names | What is fetched later would have it too |
| Drop or reuse a version number, or leave an `upgrade` for later | A world somebody lives in would not open |
| Reward opening the game at set hours, or count days in a row | The valley waits. Nobody is called back to it |
