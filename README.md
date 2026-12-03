![Curio Motion](docs/assets/header.svg)

# Curio Motion

**Editable 2.5D animation in TypeScript.** PixiJS draws vector geometry; Remotion controls frames, live preview and MP4 export.

This checkout contains the **2.2.0** source distribution. [Changes](CHANGELOG.md) · [Release and installation](docs/RELEASE_RU.md) · [Choose sounds in Player and render locally](docs/SOUND_CHOICES_RU.md) · [Migration from 1.x](docs/MIGRATION_2_RU.md) · [Русский](README_RU.md) · [Documentation](docs/README.md)

## Start

This is a source project, not an npm package. The verified environment is **macOS arm64** with Node ≥22.12, npm and a WebGL browser. Linux CI runs Node 22.12.0 and 26.13.0. Windows/Linux browser playback and export are unverified.

Download the release ZIP or clone the repository, then run:

```sh
npm ci
npm run check
npm run dev
```

At the address printed by Vite, open `/player.html?example=bookbinder-workshop-finish`. The project runs locally.

## Examples

### Animated shorts

Five shorts made with Curio Motion. Select a frame or title to open its English MP4. If GitHub shows a download page, choose **View raw**.

| Preview | Film | Model |
| --- | --- | --- |
| [<img src="docs/assets/short-films/shadow-on-break.jpg" width="216" alt="A musician facing his shadow on a bench">](docs/assets/short-films/shadow-on-break.mp4) | **[The Shadow’s on a Break](docs/assets/short-films/shadow-on-break.mp4)** · 24 s<br>A street musician’s shadow takes a seat, then taps out a rhythm for the two of them. | GPT-6.2 Astra Extra High |
| [<img src="docs/assets/short-films/spare-moon.jpg" width="216" alt="A crab lifting a pearl toward an anglerfish">](docs/assets/short-films/spare-moon.mp4) | **[Spare Moon](docs/assets/short-films/spare-moon.mp4)** · 26 s<br>A crab finds a glowing pearl and offers it to an anglerfish whose light has gone out. | GPT-6.2 Astra Extra High |
| [<img src="docs/assets/short-films/last-lantern.jpg" width="216" alt="A moth carrying an ember to the lighthouse">](docs/assets/short-films/last-lantern.mp4) | **[The Last Lantern](docs/assets/short-films/last-lantern.mp4)** · 26 s<br>A moth carries an ember across a stormy sea to relight a lighthouse. | GPT-6.2 Astra High |
| [<img src="docs/assets/short-films/midnight-toast.jpg" width="216" alt="A small robot beside an enormous red toaster">](docs/assets/short-films/midnight-toast.mp4) | **[Midnight Toast](docs/assets/short-films/midnight-toast.mp4)** · 23 s<br>A tiny robot rushes across the rooftops with a battery. Its mission ends at the kitchen toaster. | GPT-6.2 Astra High |
| [<img src="docs/assets/short-films/lights-out.jpg" width="216" alt="A firefly reaches for the lamp chain">](docs/assets/short-films/lights-out.mp4) | **[Lights Out!](docs/assets/short-films/lights-out.mp4)** · 20 s<br>A firefly switches off the bedside lamp, only to discover one more light keeping it awake. | GPT-6.2 Astra Extra High |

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

`/viewer.html?example=…` shows the saved film and source; `/index.html?example=…` shows direct Pixi rendering. Private authoring references are not needed to run the included scenes.

## Export

Install Chrome/Chromium separately. No browser is downloaded automatically.

```sh
# Set this only if the installed browser is not detected.
export CHROME_PATH="/path/to/installed/chrome"
COMPOSITION_ID=BookbinderWorkshopFinish npm run render
```

The result is `outputs/bookbinder-workshop-finish-remotion.mp4`. [Other compositions, PowerShell and troubleshooting](docs/DEVELOPMENT.md).

## Create your own scene

Open this folder in a coding agent and provide the whole reference and an explicit action. Start with [AGENTS.md](AGENTS.md), [the local authoring skill](.agents/skills/curio-authoring/SKILL.md) and [practical user/team guidance](docs/USAGE_RU.md). A small task needs an author and a human reviewer; complex interactions benefit from an independent critic.

`npm run create:example -- …` creates a blank typed scene and instructions. The author still draws the character and plans motion. [Authoring](docs/AUTHORING.md) · [API](docs/API.md) · [Stable contracts](docs/API_STABILITY.md) · [Sound catalog](docs/SFX_CATALOG_RU.md).

## Rights and support

Original code is [MIT](LICENSE). Artwork, audio and Remotion have separate terms: [ASSETS](ASSETS.md), [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

[Support scope](docs/SUPPORT_RU.md) · [Compatibility](docs/COMPATIBILITY_RU.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md).
