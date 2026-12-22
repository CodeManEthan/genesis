# First run on the real phone

The emulator run in `.github/workflows/phone-app.yml` covers the logic. This is the short list of what only a real phone
can show. About ten minutes, with the phone on a cable and USB debugging on. Do the steps in order.

| | Do | See |
| --- | --- | --- |
| 1 | `adb install genesis.apk` (the signed one) | `Success`, and Genesis with its red-roofed house among the apps |
| 2 | Turn on airplane mode, open Genesis | The valley within a few seconds. Android says once how to leave a full screen: "Got it". No bars at the top or bottom. The menu button sits beside the camera hole, not on the game |
| 3 | Turn the phone on its left side, then its right | The game turns with it and doesn't start again. The button stays next to the camera and nothing is under the camera or cut by a corner |
| 4 | Swipe in from the left edge three times | The game stays, with a line saying so |
| 5 | Swipe up to leave, wait a minute, come back | The same game, where it was |
| 6 | Turn airplane mode off. Menu, "Check now" | "There is nothing newer", or a new version ready. Before anything has been published: "could not be reached" |
| 7 | Menu, "Say what's wrong", press the microphone on the keyboard and speak, "Keep it" | The words appear as they are spoken. "Kept on this phone. 1 report is waiting." |
| 8 | Menu, "Pick a folder for reports", choose the folder the syncing program looks after, "Use this folder", "Allow" | The menu says reports are copied there and none are waiting |
| 9 | Look in that folder with the phone's file app | A folder `genesis-` and the time, with `picture.png`, `words.txt` and `about.json` in it. The picture shows the game without the menu |
| 10 | Play for ten minutes with `adb shell dumpsys battery` before and after | The phone is warm at most. Write the two levels down |
| 11 | After the next game version is published: open Genesis and touch nothing for ten seconds | The new version takes over by itself, or "New version ready" shows |
| 12 | Menu, "Go back to version 1". Close the app from the recent apps, open it again | Version 1, both times, and the menu says it is staying there. "Use version 2" ends that |

If something is off, `adb logcat -s genesis` says which version was opened, whether it reported started, and what the
look for a newer one found.
