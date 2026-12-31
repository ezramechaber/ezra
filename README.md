# ezramechaber.com

A dependency-free personal site with three views. GitHub Pages serves the repository
root on ezramechaber.com. There is no build step.

## Preview

Run `python3 -m http.server 8000` here. Open [Profile](http://localhost:8000/)
or [Take my photo](http://localhost:8000/photo/). Use HTTP so the browser can
load the modules, read the images and fetch the shared profile.

## Content

- `index.html` is the default profile and works without JavaScript. Update the
  about text, jobs, education and contact links here. The photo view reads those
  sections through `photo/profile.js` and links back here if loading fails.
- `photo/index.html` contains the prompts, short first-person bio and dialogs.
  The pages have distinct titles, canonical URLs and social previews.
- `modes.css` styles the experience picker in the profile header, camera and
  finished page. Each directory has its own `style.css`. The picker is a native
  disclosure. `modes.js` adds Escape and outside-click dismissal.

## Fridge poetry

Open [Fridge poetry](http://localhost:8000/fridge/). Drag a magnet in any direction and release near a neighbor to snap.
Swipe the bare fridge to scroll, or use arrow keys with Shift for larger steps. The clack
is synthesized locally with Web Audio. The portrait reuses the photo sheets.
The handwritten note uses a subset of Caveat Bold under the SIL OFL.

## Take my photo

Use Versions to switch views. The camera cycles through all 36 poses before
and after each shot unless paused or reduced motion is on. Swipe at 1× or
use the arrow keys to pause and step through poses. The Poses list is
available to screen readers and appears when you Tab to it. Tap the portrait, click
the shutter or press Space three times. Pinch or choose a lens to zoom, then drag to frame a
shot. Tap a thumbnail to discard it. On the finished page, select a photo to
change the composition or save a signed print.

- `photo/film.js` renders 36 poses from four AI-generated contact sheets based
  on one portrait. Each frame uses the middle 412 pixels of a 418-pixel cell.
- `photo/session.js` handles gestures, the shutter, navigation and saved crops.
  The picker uses session storage to resume a sitting in the same tab when
  available. Finished layouts can be shared with the URL, including its fragment.
- `photo/edition.js` composes the page and draws the 2400 × 1480 JPEG locally.
  The site never needs camera access. A signature stays on the page and in the
  downloaded JPEG.
- `photo/fonts/` contains Google Fonts copies of Anybody (semi-condensed 600,
  upright and italic, Latin) and the SIL Open Font License.
  The shutter sound is a generated effect.

## Made with AI

On Take my photo, open Versions and select How it works to explore
[the contact sheets](https://ezramechaber.com/photo/?how). This option
is available during the sitting and on the finished print layout.

`making.js` and `making.css` contain the explorer. It reuses the actual frames
and descriptions from the sitting. Each row represents one generated sheet.
`prompts.json` holds the four original prompts, in sheet order. The reader
inserts paragraph breaks for legibility. Copy prompt uses the original text.

On Fridge poetry, [How it works](https://ezramechaber.com/fridge/?how)
shows how the browser draws a letter, explains the snap and sound, and
links to the portrait contact sheets.
