# Curio Motion 3.0.0

**Editable 2.5D animation in TypeScript.** PixiJS draws vector geometry. Remotion controls frames, live preview and MP4 export.

**[Release 3.0.0](https://github.com/vvvivaldy/curio-motion/releases/tag/v3.0.0)** · [Русский](README_RU.md) · [Stable API](docs/API_STABILITY.md) · [Migration, install and rollback](docs/MIGRATION_3_RU.md) · [Examples](docs/EXAMPLES.md) · [Changes](CHANGELOG.md)

Use the full project for illustration and shot review. For your own application, build the private ESM tarball with `npm run pack:local` after installing the project. Pure math, timing, trajectories and diagnostics run in Node without browser dependencies. The package ships TypeScript declarations and opt-in browser adapters. Install the [ESM tarball](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-motion-3.0.0.tgz) from GitHub Releases. The package stays private in npm.

See the [two consumer projects](scripts/library/CONSUMERS.md). North Star is an original compass study. Tide Mark and Port Ticket demonstrate migration with and without sound. The [2.6 workflow](docs/PROJECT_RU.md) also covers [Canvas and WebGL](docs/RENDERERS_RU.md) and [a mixed film](docs/MIXED_RU.md) with an optional spinning top.

## Start

The local build targets macOS arm64. Use Node 22.12 or newer, npm, tar and an installed browser for drawing. Extract the [source ZIP](https://github.com/vvvivaldy/curio-motion/releases/download/v3.0.0/curio-motion-3.0.0-macos.zip) into a new directory, enter the folder and run the following commands.

```sh
npm ci
npm run check
npm run dev
```

Open `/viewer.html?example=last-page` on the local server. **Inspect frame 78** takes you to the handover and the line that controls it. **Play with sound** opens the same frame in Player. You can also launch this example directly with `npm run demo:page`.

**Try it in Codex with GPT-6.3 Astra.** Open this folder, choose the model in your client and describe the edit. The [local skill](.agents/skills/curio-authoring/SKILL.md) keeps a single author in charge by default.

> Let the first hand hold the book for four extra frames. Keep the flash, the flight and the final chord on time. Show me where the weight changes hands, then check the tap in the exported movie.

[Follow the edit frame by frame](docs/LAST_PAGE.md) · [Open the motion source](src/examples/last-page/motion.ts) · [See the six new entries](docs/EXAMPLES.md)

## Gallery from 2.3

[![A bookbinder stops the cover over a tiny light. Watch Four Frames Later, the Curio Motion 2.3 teaser.](docs/assets/v2-3/curio-motion-2.3.webp)](docs/assets/v2-3/curio-motion-2.3.mp4)

**[▶ Watch Four Frames Later · 54s](docs/assets/v2-3/curio-motion-2.3.mp4)** · [Full HD](https://github.com/vvvivaldy/curio-motion/releases/download/v2.3.0/Curio-Motion-2.3-Teaser.mp4) · [Inspect a shot offline](docs/assets/v2-3/compare.html#film) · [Chapters, captions and credits](docs/TEASER.md)

**Compare offline** in the extracted ZIP. In [the teaser](docs/assets/v2-3/compare.html#film), pause on a shot and choose **Inspect**. Or open [2.2 vs 2.3](docs/assets/v2-3/compare.html#versions) at frame 46. Then switch between [two loads](docs/assets/v2-3/compare.html#weight), [two camera positions](docs/assets/v2-3/compare.html#depth), [two handovers](docs/assets/v2-3/compare.html#timing) and [two soundtracks](docs/assets/v2-3/compare.html#sound). Open **Try this edit in Codex** below any pair for the prompt and the source. No installation needed.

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
