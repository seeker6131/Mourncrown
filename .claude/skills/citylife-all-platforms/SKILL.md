---
name: citylife-all-platforms
description: Life City (Godot 4 web game) must work on iOS, Android and PC every time. Use whenever changing any Life City input, UI, layout, screen/fullscreen/orientation, sound, login, saving, networking or web page code, and before calling any Life City change done.
---

# Life City: every change works on iOS, Android and PC

The owner plays and tests on real phones: iPhone (Safari) and Android (Chrome), and on PC browsers.
A change is done only when it has been thought through for **all three**. Say plainly which
platforms were actually tested and which were only reasoned about.

## Checklist for every change

**Input**
- A tap must still count as a tap when the finger moves a few pixels (iPhone almost always moves).
  Every `ScrollContainer` gets `scroll_deadzone` (14 in this project).
- No hover-only features: touch has no hover. Mouse wheel / keys (E, Space) are PC extras, never the only way.
- Multi-touch (pinch, joystick + button together) must not swallow single taps; stale touches can
  stay in the list on iOS when the browser skips `touchcancel`.
- Buttons are big enough for a finger (about 32 base px or more).

**Screen**
- Portrait and landscape, rotating while the game runs, fullscreen on/off, the browser bar
  showing/hiding, very small heights (a landscape phone can be under 360 CSS px) and large desktop windows.
- Anything that re-lays out on `size_changed` connects with `CONNECT_DEFERRED`, so main has applied
  the new base size first.
- The game fills the screen with no black bars (fractional stretch). Check the notch / safe area on iPhone.
- Fullscreen: iPhone Safari has no real fullscreen API for pages. The button must fail quietly and
  the game must still fill the visible area.

**Browser / web**
- iOS Safari: audio only starts after a user tap; `requestFullscreen` and `screen.orientation.lock`
  may be missing; WebGL memory is tight (keep textures small); localStorage can be wiped (guest accounts
  can be lost, so offer the Google link).
- Popups and Google sign-in run only from a direct tap.
- Text must be readable on all three. Use the bundled Thai font; emoji are not in the font, so don't use emoji in game text.

**Test before saying done**
- Run the Playwright mobile check (isMobile + hasTouch, 412x860 portrait, then rotate to 860x412,
  plus a short 915x330 landscape) and a desktop 1280x720 check. Look at the screenshots.
- Use real taps (touchscreen) in the mobile check, not only mouse clicks.
- If something can only be confirmed on a real iPhone/Android, say so and ask the owner to try it.
