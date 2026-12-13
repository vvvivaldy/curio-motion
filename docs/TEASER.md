# Four Frames Later

[Watch the film](assets/v2-3/curio-motion-2.3.mp4) · [Inspect a shot](assets/v2-3/compare.html#film) · [English captions](assets/v2-3/curio-motion-2.3.en.srt) · [Credits](assets/v2-3/CREDITS.md)

A bookbinder is about to close an atlas. There is something alive between the pages.

This 54-second English teaser compares Curio Motion 2.2 and 2.3. It uses real exports, two captures of Viewer and an independent edit with original graphics and stereo music. There is no spoken dialogue. The film has twelve chapters and optional English descriptions. Local source frames start at zero and run at 24 fps.

## Try it without installing anything

Extract the ZIP and open [the screening room](assets/v2-3/compare.html#film) in a browser with H.264 and AAC support. Press play or pick a chapter. The orange button names the comparison and frame it will open. On paired shots it follows the source frames, including the hold and half-speed replay. Titles and single shots outside the paired excerpts point to a related pose.

Use the arrow keys to step through both films. Choose **Audio A** or **Audio B**, then play the same stretch at half speed. Open **Try this edit in Codex** for the prompt and the source. When running the project locally, the same link takes you to the current frame in Viewer.

## Watch the changes

| Film time | What to look or listen for | Source |
| --- | --- | --- |
| 0:00 | The cover stops over a point of light. Watch the bookbinder's eyes. | [The Last Page](assets/v2-3/last-page.mp4) |
| 0:05.5 | Both transfers freeze at frame 46. The old case is up. The new technician is still bracing. | [2.2 and 2.3](assets/v2-3/compare.html#versions) |
| 0:11.5 | Same new drawing, different loads. The empty case lands at 76, the loaded one at 89. | [Two loads](assets/v2-3/compare.html#weight) |
| 0:14.5 | The fingertips pass behind the sash. Follow its shadow on the sill in both views. | [One hinge](assets/v2-3/compare.html#depth) |
| 0:18.5 | The drop sticks, stretches and peels away. The outline carries the action without a joint rig. | [Motion](../src/examples/raindrop/motion.ts) |
| 0:22.5 | Glass at 32, a soft pop at 77. Music plays under both. | [Original mix](assets/v2-3/raindrop.mp4) |
| 0:25.5 | The same frames with a low bounce, a bright ping and the music off. | [Compare mixes](assets/v2-3/compare.html#sound) |
| 0:28.5 | A daylight workshop from the 2.2 package gives way to a new night scene. | [Earlier workshop](assets/bookbinder-workshop-25d.mp4) |
| 0:32.5 | “Hold the book four frames longer.” In Viewer the source value changes from 0 to 4. | [Edit the handover](../src/examples/last-page/motion.ts) |
| 0:36.5 | Listen for two taps, left then right, as the weight changes hands at 78 and 82. The light appears at 101 in both. | [Step through both shots](assets/v2-3/compare.html#timing) |
| 0:40.5 | The cover rises. A firefly circles, lands on her cuff and stays put as she closes the atlas. | [Full 18-second short](LAST_PAGE.md) |
| 0:50.5 | Try the edit in Codex. Launch the example with `npm run demo:page` after `npm ci`. | [Get started](../README.md) |

## What the comparison shows

The 2.2 transfers and workshop retain their original artwork. The 2.3 studies were drawn and staged separately. Use the two 2.3 case performances to isolate the weight change. For an even closer comparison, [add three frames of hesitation](assets/v2-3/compare.html#delay) to the loaded performance. He grips the handle at 28 in both. Only the later lift and its dependent events shift.

The line about the book is an example of a direction for GPT-6.3 Astra in Codex. The source change, rendered takes and frame numbers are reproducible locally. This is a demonstration of the editing workflow. It makes no claim about model speed, success rate or an unattended run.

The stereo track places the original tap to the left and the delayed one to the right for the comparison. The glass and bounce passages play the sound from the two actual MP4 exports. See the [mix controls](SOUND_CHOICES_RU.md) and [recording credits](assets/v2-3/CREDITS.md).
