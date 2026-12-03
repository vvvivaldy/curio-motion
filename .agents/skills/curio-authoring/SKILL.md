---
name: curio-authoring
description: Author or repair a Curio Motion example from a whole reference and explicit action using the local typed scene API and staged visual evidence.
---

# Curio authoring

Use this project-local skill for a new character/action example or a visual repair. This is coding-agent authoring, not automatic reference conversion. Keep example anatomy and action timing outside shared core.

Read `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/API.md` and `docs/AUTHORING.md`. Existing examples are implementation evidence, not anatomy templates to rename. Preserve approved films and inspect the visible baseline before refactoring.

## Prepare a new example

Run from the repository root with a whole input file (inside or outside the checkout) and the user's unchanged UTF-8 ACTION file:

```sh
node scripts/create-example.mjs --id new-owl --composition NewOwl \
  --reference inputs/new-owl-whole.png \
  --action-file inputs/new-owl-ACTION.txt \
  --title 'New owl' --provenance 'Owner-supplied whole reference' \
  --width 1280 --height 720 --fps 24 --frames 288
```

The command creates only new files and refuses overwrite, traversal and symlink escape. It copies the whole reference into a new reference/<id>/ directory with a .gitignore excluding the copied media by default, copies ACTION bytes unchanged, records SHA-256/provenance, and writes a blank typed scene, v2 review plan and registration instructions. It does not draw, interpret ACTION, render or register automatically.

Read `authoring/<id>.agent.md` and `.plan.md`. Complete starter observations, assumptions, action beats and review samples in `authoring/<id>.json` before review. Keep the reference whole and authoring-only (`runtimeUsage: false`). The manifest defaults to `reference.distribution: local-only`: exclude that input from Git and static distribution. A `.gitignore` alone cannot enforce build privacy; verify the build filter before sharing. Change this privacy option only with explicit permission to redistribute the whole input. Hashes record identity, not licensing permission. Artwork notices are separate from code licensing; Remotion has its own license.

## Establish the drawing before motion

Inspect the whole reference. Separate visible facts from invented hidden views and requested substitutions. For a short video, identify three action landmarks in the existing plan. For each landmark record its time in the whole reference, the visible timing or geometry to carry over, and the matching target frame. Compare the pairs after export. Identify original choices separately from observed details. Decompose the visible scene into objects, contours, local frames, layer order, surface anchors and relationships: support, grip, containment, attachment, overlap and clearance. Match relationships to geometry the renderer consumes. Consult `docs/API.md` for current shared helpers; avoid separate approximate surfaces for drawing and contact diagnostics.

Draw held control poses at useful views and action extremes first: whole silhouette, characteristic anatomy, continuous hands, feet, props and readable environment. Specify a visible criterion for every requested action and emotion. Review native full frames against the whole reference before transitions. Passing pose/contact reports cannot approve a poorly drawn model.

For an ordinary unloaded human walk, start with the beta [walking and relaxed-arm recipe](../../../docs/API.md#unloaded-walking-and-resting-arms). Choose the limb lengths and the heel/toe contour from the drawing. Mark shoulder, elbow and wrist in a held profile and in a front view. Give the resting arm a small bend and hang the hand below the elbow. Check the projected sleeve and hand at the delivered scale. A flat front projection can hide a real elbow bend.

Follow the same anatomical leg for a full stride in both directions. At the opposite heel strike, look for the body in front of the old supporting ankle and the old thigh trailing behind its hip. Follow that toe through release, then the knee through early swing and the ankle through the next heel strike. Inspect a fixed-camera sequence of consecutive frames at the normal playback speed. Track a shoulder or head landmark against the background to locate any abrupt vertical reversal. Compare its position on neighboring frames wherever the limiting leg changes. Dimension the stride and pelvis trajectory together so grounded shoes keep their contacts and the body moves continuously. A scene measured with different proportions needs its own reach and silhouette checks.

For a walk that reads as mechanical, compare two consecutive steps with a fixed-camera recording at normal speed and a phase-aligned sequence. Inspect how the trailing heel leaves the ground, when the knee unfolds, and where the elbow and wrist reverse relative to the opposite foot. Track the shoulder line relative to the hips. A continuous curve can still dwell at a pose or reverse several parts together. Keep a floor contact fixed and preserve the exact rest pose when retiming adjacent phases.

When a walker reads as crouching, track one planted leg as the pelvis passes over it. Compare the crown and pelvis to their own floor lane at full support, before the stop, and in the final hold. Check how the hip height is set between contacts and how it changes when the other foot swings. During a turn, follow each anatomical foot through the change of depth and allow enough time for weight transfer. Inspect the back view and the neighboring frames at normal speed.

For an ordinary running request use the opt-in `core/run.ts` plan with its normal defaults; crouching/stalking is a separately authored intention, not a permanent pelvis lowering to compensate for unreachable footsteps.

For running backswing inspect the actual elbow against the drawn back contour, not only the wrist. The optional `core/arm-motion.ts` helper uses actual drawing dimensions and explicit motion calibration; keep the FK and hinge frame consistent.

For a rigid prop picked up from a surface, pin its resting frame and a contact on its drawing. Stage the approach, finger closure, lift, rotation in the hand, settling on the surface, release and withdrawal. The beta `core/grip.ts` track checks the full object frame at both handoffs. Render the hand on both sides of the actual prop where needed. Inspect the closed grasp in profile: a visible thumb and curled fingers should communicate how the object stays held. On the release, check adjacent frames for a gap or a jump, and verify the whole prop stays at rest while the hand withdraws.

For an overhand grasp, stage a view of the top edge and the thickness of the prop. Draw the approach from above. Close the thumb against the near face and curl the opposing fingers over the rim onto the far face before lifting. Choose the contact surfaces for the specific grip. A tracked point can stay aligned even when both digits appear on the same side. Draw the exposed forearm, wrist and back of the hand with a continuous outer contour. Check the open and loaded silhouettes and the release at full speed and close up. A rear finger must disappear behind the whole opaque volume. Check the real drawing with the rear layer toggled and deliberately reversed to verify that the test can reveal an overlap. For the book example, run `node scripts/check-bookbinder-grip-layers.mjs` with `CHROME_PATH` set.

Author blocking, then transitions and deliberate holds. `pose(time)` is pure and seekable; Pixi creates/reuses vector display objects and draws synchronously; Remotion owns composition, frame time and export. No ticker, accumulated clock, prerecorded movie, reference texture, sliced reference parts or new scene language. Use shared helper contracts where they fit; author actual forms and timing in the example.

## Spatial character controls before a full film

For a new 2.5D scene, use the [runnable recipes and review checkpoints](../../../docs/AUTHORING_25D_RU.md). Choose a depth convention, define world-space contacts and check the occlusion change at a clear silhouette before animating the camera.

When a scene uses depth/turning, keep one explicit rigid body space and permanent anatomical left/right IDs. The torso, shoulder/hip roots, tail and authored views must agree. Compose relative neck/head orientation from that body space; keep gaze separate. Consult the opt-in `Frame3`, directed hinge and opaque paper surface contracts in `docs/API.md`; older 2D examples keep their original defaults.

Author clean front, profile, back and action-extreme drawings before the full timeline. A numerical yaw does not create a convincing side/back drawing. Preserve the accepted character's identifying features, proportions and paper style when repairing hidden views. A turning head must not move the torso or silently switch an entire arm layer.

Check the signed elbow/knee branch in its authored shoulder/hip frame. A target can be reachable with correct lengths and still have a backwards joint. Do not project a held wrist into a convenient plane; orient the shoulder explicitly or revise the action. Correct partial visibility requires actual drawn surfaces/depth, not shoulder/root or average-depth sorting. If a hand floats in the middle of a torso without a readable chain, check for physical penetration before calling it occlusion.

At action boundaries compare orientations and corresponding actual contour/mesh vertices as well as anchor positions. A stationary head origin can hide a large rotation jump. Capture the adjacent frames around takeoff, contact and controller changes; a geometry check that only compares roots and endpoints is insufficient.

For floor/seat support inspect actual foot/paw contours or volumes and the knee/shin/pelvis clearance, not only the endpoint/contact flag. Require a clean action view and, when ambiguous, the same pose from a diagnostic side. If knee versus foot or elbow versus hand remains unclear in the main view, keep the criterion OPEN. Front/back prop materials follow the surface normal and actual projection ray, including camera elevation. Paint facial details on the real surface; they must not cut under its shell or show through its back.

Use **Проверка кадра** in the standalone Player to open a local note by frame. Check the clean frame and the geometry overlay when the scene supplies it. The same note file can be opened locally to return to the reported frame.

For recorded action sound, mark actual contact frames and the material before choosing one-shots from the sound catalog. Keep the audible attack on the contact, check surface changes from the final video, and regenerate the MP4 after replacing a recording. The wood-to-tile box transfer is a small example of this workflow.

Repair a small failing pose and its dangerous neighbors first. Send exact clean native evidence to a separate reviewer before repeating a large capture or exporting the full film. Diagnostics clarify the same pose after the clean image; colored joints and passing geometry cannot approve a confusing drawing. A final acceptance claim must distinguish frames inspected, continuous playback actually observed, and audio actually heard.

## Two levels of QA and repairs

Read [review-rules.md](references/review-rules.md) when defining criteria or diagnosing a failure. Check geometry/contracts and visible meaning; neither substitutes for the other.

Use `docs/AUTHORING.md` for current model → blocking → motion → final commands and review schema. Inspect actual native images, contact regions, dangerous neighbors, normal/slow playback and decoded final MP4 frames. Generated pending reviews stay pending until viewed. Never fill acceptance notes from scalars, source inspection, hash validity or successful tool exits.

Record each material failure: film/version → frame/time → visible symptom → source cause → focused repair → affected checks → inspected after-frames → limitations. Repair the cause, recapture affected evidence and inspect it. Keep unresolved failures explicit. Do not accept a pass while its required visual criterion fails; do not add idle oscillation to conceal missing intentional motion.

For each change of shot size, list the silhouette edges, active grip, gaze target and receiver that must stay visible for this action. Inspect the adjacent frames at native scale. For a moving support, compare body travel immediately before contact and after release as well as grip error during the hold.

For a moving mono source, use the same pose and camera as the drawing. For contact, share one action frame between the pose, the visible reaction and the sound layers. Compare Player seeks with decoded AAC, and verify any saved take against the export manifest. See docs/LANTERN_FLIGHT_RU.md and docs/AUDIO_WORKFLOW_RU.md.

Keep agent-controlled video playback muted at the browser or tab output. Measure audio through an analyser or decoded PCM without sending it to the device. Preserve the soundtrack in the exported movie.

Run `npm run check`; rendering/bridge changes also require `npm run check:port` and `npm run render` with existing Chrome. Use pinned local dependencies and `npm ci`; no global install, hosted AI or publication unless requested. Report checks, images/playback actually viewed and remaining uncertainty.
