# The Last Page

[Watch the 18-second film](assets/v2-3/last-page.mp4) · [Compare poses](reviews/2.3.md) · [Sound credits](assets/v2-3/CREDITS.md)

A bookbinder swings the cover of an atlas shut. A light appears in the gap. She stops, lifts the cover and waits. The firefly lands on her cuff. On the second try she closes the atlas slowly.

This wordless 18-second short runs at 24 fps. Pixi draws the shapes at 1920 × 1080. The Player and MP4 use the same frame clock.

## See the four-frame change

Open [Timing](assets/v2-3/compare.html#timing) in the extracted ZIP. The left side plays the original. The right side shows [frames 62–131 with the edit](assets/v2-3/handover-plus-four.mp4). The shared counter uses the original film’s frame numbers. Start at 62, select Audio A and play at half speed. Replay with Audio B. Watch where the weight changes hands and listen for the tap. Both shots cut closer at 94. Look for the first hint of light on 101 and the gap under the cover at 113.

## Try one edit

Run `npm ci` once, then `npm run demo:page`. In the viewer, choose **Inspect frame 78**. The first hand is still holding the board. The other hand has taken its weight.

In [motion.ts](../src/examples/last-page/motion.ts), set `handoverDelay` to `4` and save. Viewer reloads on the same paused frame so you can see the change. Use the arrow keys to step through frames 64–88. You can also open `/viewer.html?example=last-page&frame=82` on the local server. **Play with sound** takes that frame to Player. The menu in Player brings it back to the source view.

| Cue | Original | Edited |
| --- | ---: | ---: |
| Eyes turn to the corner | 64 | 68 |
| Receiving hand arrives | 72 | 76 |
| Load passes, tap sounds | 78 | 82 |
| Near hand comes free | 84 | 88 |
| Light appears | 101 | 101 |
| Firefly reaches the cuff | 311 | 311 |
| Cover meets the page | 397 | 397 |

Try this request in a Codex chat with the local [Curio authoring skill](../.agents/skills/curio-authoring/SKILL.md) and GPT-6.3 Astra selected in your client.

> In The Last Page, let the first hand hesitate for four more frames before giving up the book. Keep the flash, the flight and the final chord where they are. Preserve both camera cuts around the near miss. Show me the same frames before and after the edit, and check the tap in the exported audio.

Use one chat. The request names what the audience should see and what must stay fixed. The model and client are chosen outside this repository. No model is included or contacted by these commands.

## Read the scene

- [Poses and time](../src/examples/last-page/motion.ts) store local frame numbers, sample the cover angle and project two contacts. The shared [frame helpers](../src/examples/event-frames.ts) accept integer frames in order and include the neighbours of each contact in the review. The free wrist has its own resting pose after the exchange.
- [Book](../src/examples/last-page/atlas.ts) draws both covers, a page block, a sewn bookmark, foil and a shadow on the paper. A lower camera looks through the gap from frames 94 to 131. The hinge and hands stay in the same world coordinates. The close-ups on the eyes and the visitor use the main lens with different framing.
- [Bookbinder](../src/examples/last-page/artist.ts) draws the face, spectacles, hands and cloth with curves. [Workshop](../src/examples/last-page/workshop.ts) draws the shelves, light, window and workbench. [Scene](../src/examples/last-page/scene.ts) sets their overlap. Every spark is positioned from a sample of the flight path, so a backward seek recreates the trail.
- [Sound](../src/examples/last-page/sound.tsx) schedules the handover and the closing thump from the same events. The wing recording follows the insect across the room. In Player, try **Board** for **Handover** and **Oak** for **Close the atlas**. Apply each take, then toggle the music. The next local render picks up both choices.
- [Last Light](../scripts/compose-small-hours.mjs) is an original score. Low notes stop as the book drops. A higher phrase starts after the pause. The cue sheet next to an exported movie identifies the audio files that were used.

## Verify the edit

Use an installed Chromium browser. Set `CHROME_PATH` to its executable if local discovery needs help. Keep the two exports in different files. The portable commands below use a POSIX shell.

```sh
npm run check
EXAMPLE=last-page npm run check:port
COMPOSITION_ID=LastPage RENDER_AUDIO_CODEC=aac RENDER_OUTPUT=outputs/my-last-page.mp4 npm run render
```

To reproduce the offline exercise, add `RENDER_RANGE=62:131` with a separate output filename. The endpoints are inclusive. Check the full film muted first, then with the score. Look for actual contact at the board edge, a visible sliver of air at frame 113, a held decision and the restrained second close. Test results establish timing and reproducibility. The emotional reading is a viewer judgement.

## Compare techniques

| Open in the local viewer | Change | Watch |
| --- | --- | --- |
| `case-transfer-light` and `case-transfer-heavy` | Set `hesitation` to 3 in [weight-motion.ts](../src/examples/case-transfer/weight-motion.ts) | The heavy lift starts later. Both boots and the handle stay planted during the hold. |
| `raindrop` | Set `peelDelay` to 5 in [motion.ts](../src/examples/raindrop/motion.ts) | The glass seam holds while a continuous outline stretches. The body springs free at frame 77 without a skeleton. |
| `window-turn` and `window-turn-side` | Set `openAngle` to 32 in [motion.ts](../src/examples/window-turn/motion.ts) | The thumb is on the near face. The four finger pads stay behind the upright. Compare the sill shadow at frame 79. |

Use **Compare loaded** or **Compare empty** at frame 46 to switch cases without moving the playhead. Try **Side view** and **Front view** at frame 79 in the window study.

These are six editable entries including the short. They use the existing core and Remotion bridge. The drawing files and scene-specific helpers are examples you can change. See [the stable source contract](API_STABILITY.md) for the supported API.
