[![A bookbinder stops the cover over a tiny light. Watch Four Frames Later, the Curio Motion 2.3 teaser.](docs/assets/v2-3/curio-motion-2.3.webp)](docs/assets/v2-3/curio-motion-2.3.mp4)

**[▶ Watch Four Frames Later · 54s](docs/assets/v2-3/curio-motion-2.3.mp4)** · [Full HD](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/Curio-Motion-2.3-Teaser.mp4) · [Inspect a shot offline](docs/assets/v2-3/compare.html#film) · [Chapters, captions and credits](docs/TEASER.md)

# Curio Motion

**Editable 2.5D animation in TypeScript.** PixiJS draws vector geometry. Remotion controls frames, live preview and MP4 export.

**2.5.0** · [Download source ZIP](https://github.com/vvvivaldy/curio-motion/releases/download/v2.5.0/curio-motion-2.5.0-macos.zip) · [Release and SHA-256](https://github.com/vvvivaldy/curio-motion/releases/tag/v2.5.0) · [Changes](CHANGELOG.md) · [Release and installation](docs/RELEASE_RU.md) · [Choose sounds in Player and render locally](docs/SOUND_CHOICES_RU.md) · [Migration from 1.x](docs/MIGRATION_2_RU.md) · [Русский](README_RU.md) · [Documentation](docs/README.md)

**New in 2.5.0** · [Night Mail](docs/ACTING_RU.md) compares three reactions and secondary motion. [Camera studies](docs/CAMERA_RU.md) compare a dolly, a change of focal length and an orbit. [Follow the light](docs/PAGE_FOLLOW.md) revisits The Last Page with the same handover and a new gaze.

**Compare offline** in the extracted ZIP. In [the teaser](docs/assets/v2-3/compare.html#film), pause on a shot and choose **Inspect**. Or open [2.2 vs 2.3](docs/assets/v2-3/compare.html#versions) at frame 46. Then switch between [two loads](docs/assets/v2-3/compare.html#weight), [two camera positions](docs/assets/v2-3/compare.html#depth), [two handovers](docs/assets/v2-3/compare.html#timing) and [two soundtracks](docs/assets/v2-3/compare.html#sound). Open **Try this edit in Codex** below any pair for the prompt and the source. No installation needed.

## Start

The release contains the editable source project. The verified environment is **macOS arm64** with Node ≥22.12, npm and a WebGL browser. Linux CI runs Node 22.12.0 and 26.13.0. Windows/Linux browser playback and export are unverified.

Download the [release ZIP](https://github.com/vvvivaldy/curio-motion/releases/download/v2.5.0/curio-motion-2.5.0-macos.zip) or clone the repository, then run:

```sh
npm ci
npm run check
npm run dev
```

Open `/viewer.html?example=last-page` on the local server. **Inspect frame 78** takes you to the handover and the line that controls it. **Play with sound** opens the same frame in Player. You can also launch this example directly with `npm run demo:page`.

**Try it in Codex with GPT-6.3 Astra.** Open this folder, choose the model in your client and describe the edit. The [local skill](.agents/skills/curio-authoring/SKILL.md) keeps a single author in charge by default.

> Let the first hand hold the book for four extra frames. Keep the flash, the flight and the final chord on time. Show me where the weight changes hands, then check the tap in the exported movie.

[Follow the edit frame by frame](docs/LAST_PAGE.md) · [Open the motion source](src/examples/last-page/motion.ts) · [See the six new entries](docs/EXAMPLES.md)

## Examples

### Animated shorts

#### Featured shorts

**[The Last Page](docs/assets/v2-3/last-page.mp4)** · 18 s · 2.3

A bookbinder is about to shut her atlas when a light flickers between the pages.

[![A firefly approaches the bookbinder in her moonlit workshop](docs/assets/v2-3/last-page.jpg)](docs/assets/v2-3/last-page.mp4)

[Watch the short](docs/assets/v2-3/last-page.mp4) · [See the poses and compare the films](docs/reviews/2.3.md) · [Sound credits](docs/assets/v2-3/CREDITS.md)

**The Shadow’s on a Break** · 24 s · GPT-6.2 Astra Extra High

A street musician’s shadow takes a seat, then taps out a rhythm for the two of them.

https://github.com/user-attachments/assets/b4c07a80-594a-458b-9581-b6a2ddf9340e

**Lights Out!** · 20 s · GPT-6.2 Astra Extra High

A firefly switches off the bedside lamp, only to discover one more light keeping it awake.

https://github.com/user-attachments/assets/c59edb23-0d16-465f-8fec-a00641c37938

#### More shorts

**Spare Moon** · 26 s · GPT-6.2 Astra Extra High

A crab finds a glowing pearl and offers it to an anglerfish whose light has gone out.

https://github.com/user-attachments/assets/0b45b2cf-4fa6-4aa1-b473-6ec600f26e9c

**The Last Lantern** · 26 s · GPT-6.2 Astra High

A moth carries an ember across a stormy sea to relight a lighthouse.

https://github.com/user-attachments/assets/561c1d3a-5719-42a5-bbe7-0dc780be49e5

**Midnight Toast** · 23 s · GPT-6.2 Astra High

A tiny robot rushes across the rooftops with a battery. Its mission ends at the kitchen toaster.

https://github.com/user-attachments/assets/deb24d37-162a-413d-8620-608d32dfbb08

[Music and sound credits](docs/assets/short-films/CREDITS.md)


### Showcase reels

| Locations · continuous camera move | Characters · four scenes |
| --- | --- |
| [![Wind moves a pennant beside a watermill](docs/assets/curio-locations.jpg)](docs/assets/curio-locations.mp4) | [![The Amber robot waters a plant](docs/assets/curio-characters.jpg)](docs/assets/curio-characters.mp4) |
| A rightward camera move past the watermill, window, door, forge, crane and pier. [Watch MP4 · 25 s](docs/assets/curio-locations.mp4) | The bookbinder passes an atlas between his hands, the Amber robot waters a plant, a stonecutter works a chisel, and the lighthouse keeper walks around a crate. [Watch MP4 · 36 s](docs/assets/curio-characters.mp4) |

[Live scenes and timestamps](docs/EXAMPLES.md#демонстрационные-подборки)

### Full films

| Example | Live Player | Film |
| --- | --- | --- |
| Bookbinder workshop in 2.5D | `/player.html?example=bookbinder-workshop-finish` | [8.5 seconds](docs/assets/bookbinder-workshop-25d.mp4) |
| Amber robot in 2.5D | `/player.html?example=amber-robot-25d` | [10 seconds](docs/assets/amber-robot-25d.mp4) |

[All examples and 1.x compatibility archive](docs/EXAMPLES.md).

`/viewer.html?example=…` shows the live scene beside the code. While paused, the URL remembers the frame and selected file. Use **Film** for the saved export when available. `/index.html?example=…` shows just the Pixi canvas. Private authoring references are not needed to run the included scenes.

## Export

Install Chrome/Chromium separately. No browser is downloaded automatically.

```sh
# Set this only if the installed browser is not detected.
export CHROME_PATH="/path/to/installed/chrome"
COMPOSITION_ID=BookbinderWorkshopFinish npm run render
```

The result is `outputs/bookbinder-workshop-finish-remotion.mp4`. [Other compositions, PowerShell and troubleshooting](docs/DEVELOPMENT.md).

## Create your own scene

Open the project root in Codex. Name an existing scene and the change you want, or provide a whole reference and an explicit action for a new scene. One author handles animation and review by default. See [AGENTS.md](AGENTS.md), the [local skill](.agents/skills/curio-authoring/SKILL.md) and [chat examples in Russian](docs/USAGE_RU.md).

`npm run create:example -- …` creates a blank typed scene and instructions. The author still draws the character and plans motion. [Authoring](docs/AUTHORING.md) · [API](docs/API.md) · [Stable contracts](docs/API_STABILITY.md) · [Sound catalog](docs/SFX_CATALOG_RU.md).

## Rights and support

Original code is [MIT](LICENSE). Artwork, audio and Remotion have separate terms: [ASSETS](ASSETS.md), [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

[Support scope](docs/SUPPORT_RU.md) · [Compatibility](docs/COMPATIBILITY_RU.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md).
