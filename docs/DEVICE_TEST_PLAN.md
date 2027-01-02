# Physical device test: the visual update

Automated tests run in a desktop browser that imitates a phone. They can't show heat, real touch, or Safari's behaviour. This list needs real devices and a person.

**Devices, at least:** one mid-range Android two to four years old (Chrome), one iPhone three or more years old (Safari), one recent phone of either kind. A tablet if available.

**Setup:** build with `VITE_NEW_VISUALS=1` and open it over the local network or a private preview. Use a test account, never real data. Don't use the production site.

Write pass, fail or a note in each box.

| # | Check | Android | iPhone |
|---|---|---|---|
| 1 | The Space opens in under 3 seconds on mobile data | | |
| 2 | The room fills the screen well, and nothing hides behind the notch or home bar | | |
| 3 | Pinch zoom is smooth and stays where your fingers are. The page itself doesn't zoom | | |
| 4 | One finger pans. Swiping doesn't trigger the browser's Back | | |
| 5 | Petting, dragging and two-finger stretching a companion | | |
| 6 | Movement stays smooth for five minutes. The phone is warm at most | | |
| 7 | Battery used in ten minutes (write the number) | | |
| 8 | Morning, afternoon, evening and night all look right. Names and buttons are easy to read outdoors | | |
| 9 | Immersive view, and leaving it | | |
| 10 | Decorating: add, drag, turn, remove, undo, save, reopen | | |
| 11 | Each of the six rooms opens | | |
| 12 | Rotating the phone keeps the room centred | | |
| 13 | Switching apps for a minute and coming back | | |
| 14 | Reduce Motion on: nothing drifts, sways or twinkles | | |
| 15 | TalkBack or VoiceOver: companions, zoom, View and Decorate are announced and usable | | |
| 16 | Largest system text size: no cut-off buttons | | |
| 17 | Airplane mode after the first visit: a clear message or a working room, never a blank screen | | |
| 18 | Installed to the home screen, it behaves the same | | |
| 19 | An older companion is still round, can switch to the new shape and back | | |

Record the device, system version, date and tester. When every row passes, note it in `release-gate.json`.
