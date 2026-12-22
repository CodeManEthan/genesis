# The phone

The game is played on an Android phone, held upright, with one thumb. The app is a thin shell that carries this same web build and fetches newer ones. This page says
what the build must give the shell, and what must not be done on the way there. Numbers are guesses unless marked **measured**. "To check" means: look it up again before relying on it.

## 1. The app and the web build

**The app** is one full-screen web view, the build it was shipped with, and a small bridge. It has no rules of the game in it. It opens the build from its own storage under a made-up
`https` address, because scripts loaded from bare files are refused (to check for the web view in use). That address never changes, whatever version is inside.

| The web build must give | How |
| --- | --- |
| Static files only | `site` builds to a folder that works from any folder and any address: relative links, no server, nothing fetched from elsewhere. Code, words, art and sound are all inside |
| `version.json` beside the page | Exactly what is below |
| Everything of the machine behind `Device` | Section 6 of [the foundation](foundation.md). `page/device.ts` picks the browser's or the shell's. Nothing else in the page touches storage, clocks, sharing or the network |
| To hide, show and go back as any web page does | Section 2. Nothing is added to `Device` for it |

**`version.json`** holds these four things and nothing else. It is written by the last step of the site's build and never by hand. The same step makes every address in the files relative, because the site's build writes `/_astro/…`, and puts `version.json` at the root, where `/world/` reads it as `../version.json`:

```json
{
  "build": 412,
  "shell": 1,
  "rules": { "life": 1, "hands": 1, "river": 0 },
  "files": { "world/index.html": { "size": 5120, "sha256": "9f2c…64 letters" } }
}
```

| Field | What |
| --- | --- |
| `build` | A whole number, one higher for every build that is put out, never used twice: `git rev-list --count HEAD` on the branch that is put out, from a full clone; the build stops if `git rev-parse --is-shallow-repository` says true. The page has the same number compiled in |
| `shell` | A whole number: the lowest version of the shell this build works in. A browser takes no notice of it |
| `rules` | Every name of `PART_NAMES` with its `version`, 0 for a stub: the same as `World.rules` of a new world |
| `files` | Every file of the build but `version.json` itself. The name is its path from the folder `version.json` is in, with `/`, and no `..`; `size` in bytes; `sha256` of its bytes in small hex letters |

A browser's `Device.newer()` fetches it past the cache and answers whether its `build` is higher than the one compiled in. No answer from the network is `false`.

**A new version.** Once in a while, with a network, the shell reads `version.json` at the one address it knows. If `build` is higher and `shell` allows it, it fetches the files into a new folder beside the old one and
checks every size and sum. Only then `Device.newer()` is true, and the page may show one quiet line. **It is used the next time the game is opened, and never under an open world.** Half a download is thrown away.
Coming back to an app that was only hidden is not opening it.

The first `store` that succeeds tells the shell that a build works. If a new build is opened and never gets that far, the shell opens the one before it the next time. An older version cannot open a save written by newer rules (`why: 'newer'`), so before a new version first opens a world, the shell puts a copy of the save aside
and going back uses that copy. The copy goes when the new build has been opened a second time and has stored again.

**Old saves open.** Always, in every later version: that is what `format`, `rules` and each part's `upgrade` are for, and [testing](testing.md) keeps a save of every released version. "Damaged" and "newer" are
said in plain words, with a way to save the file. A save that will not open is never deleted.

## 2. What the shell does for `Device`

| | In the app | In a browser |
| --- | --- | --- |
| `now` | The phone's clock. Only the page asks | The same |
| `list`, `load`, `store` | Files in the app's own storage, one for each world. Written beside the old one, read back, then put in its place | IndexedDB, written the same way. Ask for lasting storage |
| `share`, `open` | The phone's own sheet for sharing and picking a file | Download and file field |
| `newer` | As above | `version.json` compared. The next load is the new one |

A copy is 33 to 35 KB with a few people and 81 KB with 120, and three are kept. Every further land adds about 27 KB to each copy. Ten hours of log are 76 to 128 KB, and 472 KB for a thumb that is never still (all **measured**). So a save is one text of some 200 to 700 KB after ten hours. `old` pieces may be zipped.
Clearing the app's data or removing it takes the worlds with it, so the phone's own backup is left on (to check, with its size limit), and a world can be saved to a file at any time.

**The back button** takes away the topmost thing: a card, then a whole-screen panel, then the look at another land. With nothing open it leaves the app. It never undoes something done in the valley and never asks "are you sure".
The page does it with the browser's own history. Opening the first of these calls `history.pushState` once, with the address unchanged. On `popstate` the page closes the topmost thing, and if something is still open it pushes again. Closing the last one by hand calls `history.back()`, and that one `popstate` is let pass. The shell sends its back button to the web view's own "go back" while there is something to go back to, and otherwise leaves. So a browser's back button does the same.

**Being hidden** (a call, the lock, another app): the page listens to `visibilitychange` on the document, and to `pagehide` as a second chance; the shell pauses and resumes its web view, which is what sends them (to check). On hidden: stop drawing, stop every timer and sound, `put` and `pack`, set `closedAt`, as at every `store`, from `Device.now()`, `store`. It must be done within 100 ms, because the phone may end the app at any moment afterwards without a word. Saving every 5 seconds and after every act is what really protects the world. Nothing runs while hidden.
On visible, `awayHours(t, closedAt, now)` says what to do, and opening the app afresh goes the same way. 0 hours, under 20 minutes: the same moment goes on, with the same person. More: one `world/away` by `u0` in the log, lived a day at a time between frames with `awayBegin`, `awayOn` and `awayEnd` behind the last picture. Then `pack` and `store`, `world/be` for whoever it was, and the one account of what happened. While an absence is being lived nothing is stored and `closedAt` stays as it was, so if it is hidden again halfway, it is lived from the beginning the next time.

**No network:** everything works, for ever. Nobody signs in. The only thing missing is a newer version, and nothing says so.

## 3. One thumb

- **Everything can be done by tapping.** A tap on the ground walks there. A tap on a person or a thing opens its card from the bottom. The act button and its one line are at the bottom right.
- **Holding** the lower left third walks by heading. It can be changed to the right, and then the act button is at the left. It is never needed.
- Dragging elsewhere moves the view; it comes back to whoever is being controlled at the next step. Two fingers zoom, and so do two buttons.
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

The rules cost little: a copy and a minute of play open in one to two tenths of a second on an ordinary phone, a guess from 87 and 229 ms with a processor slowed four and six times (**measured**, one run each). A week away takes 0.1 s here with 12 people and 2.5 s with 120 (**measured**), several times that on a phone, so it is shown passing. Drawing is what costs.

| When | Frames a second |
| --- | --- |
| Walking, or dragging the view | 60, or 30 where the phone cannot hold it |
| People at work, nothing touched | 30 |
| Nothing touched for a minute, or the phone is saving power | 15 |
| A panel covers the land | Only when something changes |
| Hidden or locked | 0 |

The world keeps 20 ticks a second whatever the frames do, but for the night with everybody asleep: then 840 a second, however many frames that is. If frames run late for 3 seconds, drop in this order: sharpness from three to two, the glow of the lights, then 30 frames to 20. The edge of the light is never dropped.
Only the land in view is held as a picture; nine lands took 203 MB (**measured** earlier), and a phone ends apps that take too much. One hour of play should cost under 10% of a battery and leave the phone no warmer than a video does. That can only be found out on a real one.

## 6. To try on real phones

A cheap Android and a newer one: an hour of play for heat, memory and battery; a call; the lock; the app ended by the phone while hidden; a clock set a year on and back; a full disk; flight mode; the largest words; a new version while a world is open; a download cut off halfway; a save from every earlier version; the back button on every panel.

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
| Give the page more of the phone than `Device` names | What is fetched later would have it too |
| Drop or reuse a version number, or leave an `upgrade` for later | A world somebody lives in would not open |
| Reward opening the game at set hours, or count days in a row | The valley waits. Nobody is called back to it |
