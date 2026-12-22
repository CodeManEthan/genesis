# The phone app

An Android app that carries the game. It is installed once; after that it finds newer versions of the game by itself.
The app is only the shell: it holds the game's file, shows it, keeps its saves, and swaps in a newer one when there is
one. The code is in `phone/`.

| Part | What it is |
| --- | --- |
| `phone/core/` | Everything that is decided: which version runs, updates, saves, reports, where things go on the screen. Plain Kotlin, tested without a phone |
| `phone/app/` | The Android part: one screen, the WebView, the menu, the folder picker |
| `phone/first/walk.html` | The game that comes inside the app for now, a copy of the walking page. A stand-in: any page will do |
| `phone/trial/` | Runs the real app in an emulator against a server that lies |
| `phone/icon/` | Draws the icon from `src/art.ts`: a house and a fir, both unchanged |
| `src/phone-bridge.ts` | What the game and the app say to each other, with types |
| `scripts/phone-build.mjs` | Makes a version of the game ready to publish |

Application id `com.codemanethan.genesis`, Android 14 and up, built for Android 16. The only permission is the internet.
The only library besides Kotlin's own is `androidx.webkit`.

## Publishing a new version of the game

1. Make the game one HTML file that asks the network for nothing.
2. Get the `phone-builds` branch into a folder of its own, and run the script into it:

   ```sh
   git worktree add ../phone-builds phone-builds
   node scripts/phone-build.mjs page.html --version 2 --news "Towns have wells now." --out ../phone-builds
   ```

   The first time, the branch has to be made. It needs nothing in it but what the script writes:
   `git worktree add --orphan -b phone-builds ../phone-builds`.
3. In that folder, commit `genesis-2.html` and `latest.json` together, and push.

The number must be higher than any used before. The script refuses a lower one, and a phone never looks at a number it
already has. The number inside the app is 1, so the first one published is 2. GitHub may go on serving the old
`latest.json` for about five minutes. Files of old versions can be deleted from the branch whenever.

- `--stand-in` is for a page that doesn't know about the app, such as the walking page: it adds the few lines that report
  it started. Without that report a version is dropped after twenty seconds.
- `--needs-app 2` keeps a version from apps older than that, which say plainly that a newer app is needed.

`latest.json`:

```json
{
  "version": 2,
  "date": "2026-12-22",
  "news": "Towns have wells now.",
  "file": "genesis-2.html",
  "size": 515075,
  "sha256": "64 small hex digits",
  "needsApp": 1
}
```

**Whoever can push to `phone-builds` decides what runs in the app.** The hash guards against a broken download, not
against that. Such a page could read and change the game's saves on the phone, though not the reports. So keep the
branch protected, and never give up the account's or the repository's name while the app is in use: whoever took the
name over would own the address.

## Updates, step by step

- The app opens at once on the newest whole version it has. The first is inside the app, so this needs no network.
- In the background it asks for `latest.json`, and then for the file it names. The address is in one place,
  `phone/app/build.gradle.kts`. Redirects are not followed. It is asked at each opening, and on coming back after ten minutes away.
- The file is written beside the others, read back from the disk, checked for size and hash, and only then given its
  place by a rename. It is checked again each time it is opened.
- If it arrives within eight seconds of opening and nothing has been touched, it takes over. Otherwise "New version
  ready" shows for half a minute, and the menu goes on offering it. It is used at the next opening in any case.
- A version has twenty seconds on screen to report itself started. If it doesn't, it is dropped, except that one which
  has started before is opened once more first. One that stops twice within its first minute is dropped too, and so is
  one that is closed twice while still blank after eight seconds. Being ended by the phone's owner, or by installing a
  newer app, doesn't count: Android says which it was. When a version is dropped, the last version that did start comes back, and one line says so. It is not fetched again
  unless "Check now" or "Try version N again" is pressed, or a newer app is installed.
- Three versions are kept, besides the one inside the app. The one running, the one being stayed on and the last good
  one are never thrown out.
- "Go back to version N" stays there, through new openings and new versions, until "Use version N" is pressed.
- If nothing on the phone starts, the app says so and leaves the menu working.

## Saves

The page always lives at `https://genesis.invalid/`, an address no network can have. **It must never change**: what a
page keeps in its own storage belongs to that address. A game should keep its real save through `save()` in
`src/phone-bridge.ts`, which writes the whole text beside the old one, reads it back, and then swaps them. The copy
before it is kept in case the newest is ever damaged.

Every save says which version of the game wrote it, and the last save by each of three other versions is kept too. After
going back, an older game may find a save from a newer one. If it can't read it, `others` in what `load()` gives has the
one it wrote itself. The app doesn't judge which to use; **the game has to look at `gameVersion`.** What a page keeps in
its own storage has none of this.

Uninstalling the app deletes the saves. So does "Clear storage" in Android's settings. The app is left out of Android's
cloud backup and phone-to-phone copying, so that nothing leaves the phone unasked; the price is that a new phone starts
empty.

## Reports

"Say what's wrong" in the menu keeps a folder: `picture.png` (taken before the menu opened), `words.txt`, `about.json`
(time, versions, phone model), and `game-log.txt`, `game-state.txt` and `console.txt` when there is something in them.

They are in the app's own files until a folder has been picked, once, in Android's own picker. Then each is copied to
`genesis-<time>` in that folder, now and at every opening until it has worked, and read back to be sure. `about.json`
goes last, so a folder that has it is whole. The menu shows how many wait. "Share" hands one, zipped, to an app chosen
on the spot; it goes on waiting until it is copied or deleted, since the app can't know if it arrived.

No address for reports exists in the code.

## What the page can and can't do

It is one file, and may use what is in it. Requests are answered from memory or refused; a content security policy
refuses them before that; the WebView is told to load nothing from the network; its proxy is set to a port where nobody
listens; and the parts of the browser for calls between devices are taken away. That stops mistakes and ordinary code.
It is not proof against a page written on purpose to get out: a browser has corners that no setting covers, such as
looking up a name, or a call made from inside an empty frame. What the page could carry out that way is the game's
saves. It has no way to ask for a report. Android's WebView is also told not to
report to its maker (usage statistics and Safe Browsing are off). The app's own request sends no more than
"Genesis" as its name, in place of the usual line with the phone's model.

## Building

GitHub's machines do it: `.github/workflows/phone-app.yml` runs on every push to its branch that touches the app. The
result is the artifact `genesis-unsigned`: the app and its SHA-256. The run's log says the same hash. To build by hand,
with an Android SDK (platform 36), Java 21 and Node 22.18 or newer:

```sh
cd phone && ANDROID_HOME=~/Android/Sdk ./gradlew :app:assembleRelease
```

The plain part needs no Android tools: `cd phone && ./gradlew :core:test`.

For a new app, as opposed to a new game, raise `versionCode` and `versionName` in `phone/app/build.gradle.kts`.

## Signing

The app is built unsigned. An app must be signed to be installed, and every later one with **the same key**: Android
refuses an update signed with another, and removing the app to get round that deletes the saves. Keep the key and its
password outside this repository, with a copy somewhere safe.

Make the key once:

```sh
keytool -genkeypair -keystore genesis.jks -alias genesis -keyalg RSA -keysize 4096 -validity 20000 -dname CN=Genesis
```

Take the app from the right run. Anyone can propose a change to a public repository, and a run of theirs can carry an
artifact of the same name. Open the run from the list for the branch, see that it was started by a push and shows the
commit that is wanted, and compare the hash with the one in that run's own summary. The hash file beside the app only
shows that the download is whole. Then sign. `apksigner` comes with the Android build tools:

```sh
sha256sum -c genesis-unsigned.apk.sha256
apksigner sign --ks genesis.jks --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --out genesis.apk genesis-unsigned.apk
apksigner verify --min-sdk-version 34 -v genesis.apk
```

It asks for the password. The scheme has to be **v2 or v3**; signing with both, as above, is best. The old one, v1 (what
`jarsigner` does), is not enough: Android refuses it for an app built for Android 11 or later. The unsigned app is
already aligned, and must not be changed after signing.
