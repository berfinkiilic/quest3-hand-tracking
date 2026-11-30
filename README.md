# FIELD / 70 — hand-tracked architectural walkthrough

A static, first-person architectural demo for Chrome/Edge on desktop and the Meta Quest 3 Browser. One GitHub Pages HTTPS URL, two input adapters, one gesture and locomotion engine. No server installation, API keys, build, bundler, or npm install is required to use the site.

## 1. Publish it (GitHub Pages)

1. Extract `webxr-walkthrough.zip`.
2. Sign in to [GitHub](https://github.com/) and choose **New repository**. Name it, for example, `field-70`, make it **Public**, and create it. Do not put private student data in the repo.
3. Choose **Add file > Upload files** (or **uploading an existing file** in an empty repository). Upload the **contents** of the extracted ZIP, preserving the `js/` and `tests/` folders. `index.html` must be at the repository root, not inside another folder. Commit to `main`.
4. Open the repository's **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/(root)**, then **Save**.
5. When GitHub displays the deployed website address, use **Visit site** or copy the HTTPS URL. Example only: `https://YOUR-USERNAME.github.io/field-70/`. The example is not a deployed site.
6. Open that exact same address on your desktop and in the Quest 3 Browser. Do not open the GitHub source-file page or double-click the HTML file. Browser modules, webcam, and immersive XR need the proper origin/context.

If Pages reports an error, inspect the Actions/Pages deployment and verify that `index.html`, `style.css`, and `js/main.js` are at the correct paths. GitHub Pages is the only deployment step. The site downloads pinned Three.js and MediaPipe libraries from jsDelivr; the hand model is downloaded from Google. Internet access is needed; the project is not offline/self-contained with respect to third-party libraries.

## 2. Desktop (Chrome or Edge)

1. Open the published HTTPS URL in a recent Chrome or Edge browser. The test scene should appear immediately, without asking for the webcam.
2. Click **Start camera**, accept browser camera permission, and allow the hand model to load. A mirrored webcam feed and tracked hand skeleton should appear. Processing uses MediaPipe locally in the browser, not a backend. There is no capture upload in the source code.
3. Hold your hand in the camera view and try each pinch separately. Separate the other fingers to avoid overlapping contacts. Release to stop. After loss of tracking, open the visible hand(s) before trying again.
4. Click **Stop camera** to release the webcam and use the optional keyboard. W / Up = forward, A / Left = turn left, D / Right = turn right. Drag the scene with the mouse to look around. Camera and keyboard modes are mutually exclusive to prevent an old key from overriding tracking loss.
5. Use **Reset position** to return to the entrance; the walk and turn sliders are adjustable. They are shared with VR and can be set before entering.

If permission is denied, use the browser's site permissions to allow the camera, then click Start camera again. If the camera is in use elsewhere, close that application. If the library or WASM fails to load, verify CDN access, try Chrome/Edge, and check DevTools Console/Network. Keyboard mode does not need MediaPipe. A hidden desktop tab releases the camera; restart it when returning.

## 3. Meta Quest 3

1. In the Quest settings, enable **Hand and Body Tracking** (the exact menu label depends on OS version; search Settings for hand tracking). Enable automatic switching between hands and controllers if available. Meta help: https://www.meta.com/help/quest/290147772643252/.
2. Set a safe boundary and a correctly calibrated physical floor. Use a clear stationary play area. Smooth artificial turning/walking can be uncomfortable; start with low speeds and stop if you feel unwell.
3. Launch the built-in **Meta Quest Browser**, not a desktop browser mirrored inside the headset. Open the same published HTTPS address from section 1. Click **Enter VR**, accept immersive permissions if prompted, and put controllers down so the headset switches to hands. You can select Enter VR with the controllers first if necessary.
4. The app requests an `immersive-vr` session with required `local-floor` and optional `hand-tracking`. If floor-space support fails, select **Use estimated floor** on the page and click Enter VR again. Stand at your configured eye reference height on the first valid pose for this fallback. The ordinary floor-based mode is preferred.
5. Look around naturally, show your hands, then test each gesture. Small green joint markers and a small head-following status label indicate tracked input. No webcam or MediaPipe inference occurs inside VR. If the overlay says to enable hand tracking, check headset settings and put controllers down. A session without hand input still lets you look around, but gesture movement stays stopped.
6. To exit, use the headset's system/browser exit-immersive UI (or the page Exit VR button if accessible). The app restores desktop projection/pose and stops native hand input. The desktop webcam stays off until you explicitly start it again.

The app does not attempt to intercept the headset's system gesture or override OS input. Pinches used by the system UI may interrupt tracking; movement will stop when valid tracking disappears. Keep palms comfortably visible, not facing directly into the system-menu gesture posture.

## 4. Gesture mapping and safety policy

| Pinch (hold) | Action |
|---|---|
| Thumb tip + index tip | Walk forward |
| Thumb tip + pinky tip | Turn right |
| Thumb tip + ring tip | Turn left |
| Release | Stop that action (no coast or inertia) |

Both hands are supported. Native XR joint positions and MediaPipe 3D world landmarks map to the same named joints. Each fingertip distance is divided by the mean of wrist-to-middle-MCP and index-to-pinky-MCP distances. Default press ratio < 0.24; release ratio >= 0.34. This hysteresis avoids rapid oscillation near a boundary. Tune these ratios in `js/config.js` if real hardware testing indicates a need.

- Per hand, one pinch is latched. Similar competing contacts stop movement; release completely to rearm. Switching directly to another pinch also requires a neutral state.
- Across hands, any ambiguity stops all motion. Opposing left/right turns stop all motion until hands are open. Otherwise forward takes priority over a single turn; two identical gestures count once.
- If any previously valid hand disappears, all actions stop, even if the other hand is still pinching. A fully neutral frame is needed before resuming. Missing or nonfinite joint positions invalidate a hand.
- In desktop mode, inference samples are reused only while fresh (200 ms maximum timestamp age); normally release is detected on the next webcam inference sample (target up to 30 Hz). Actual latency depends on the webcam, model, and CPU. In VR, joints are sampled from the current XRFrame on each relevant render frame. No pose prediction or input smoothing is used by the app. Session visibility or missing viewer pose suppresses locomotion. Tracking quality and ring/pinky separation need real-world tuning.
- Walk speed defaults to 0.85 m/s; turn speed defaults to 45°/s. Frame delta time is in seconds, capped at 50 ms to prevent a large leap after a stalled frame. At normal frame rates, travel is frame-rate independent. Very slow frames intentionally reduce effective speed.

## 5. What 1:70 means here

There are **two distinct coordinate systems**. The physical source model has units of meters at scale 1:70. The Three.js rendered scene, the player's rig, and WebXR poses use **full-size meters**. The model is enlarged on import to reproduce first-person human-scale architecture, not displayed as a tabletop miniature.

```
S = 70
modelMeters = realMeters / S
worldMeters = modelMeters * S
1.60 / 70 = 0.022857142857 model meters (~22.86 mm)
0.022857142857 * 70 = 1.60 world meters
```

The demo is constructed in physical model units underneath `modelRoot`, which has scale `(70,70,70)`. A 2.2 m door is 0.0314286 m in the source model and 2.2 m in the rendered world. The 1 m reference cube is 0.0142857 m in the source and 1 m in the world. A world walk of 0.85 m/s corresponds to 0.0121429 model m/s. Changing the scale denominator in `js/config.js` changes model-space conversion, not the real-size test scene, locomotion, or the headset's natural tracking. Change the denominator to match a different source model.

The camera is a child of an **unscaled** player rig, which is separate from the scaled model. Desktop camera height is `eyeHeightM` above the scene floor. In XR, Three.js applies the native headset stereo and head pose; no code shrinks, manually sets, or overwrites an active XR head pose. With `local-floor`, the XR floor is at the world floor (Y=0) and actual tracked eye height is preserved. A person at 1.73 m will see from 1.73 m, not an artificially forced 1.60 m. The configured 1.60 m is a reference for desktop and the scale markers. In fallback `local` space, one constant rig Y offset equals `eyeHeightM - firstTrackedHeadY`, so initial eye height is the reference and subsequent real-world vertical tracking remains intact; the true physical floor is only estimated. Re-enter VR if the fallback needs recalibration.

Translation is along the current headset/desktop camera forward vector projected onto the XZ plane and normalized. When pointing vertically, the last valid horizontal direction is used. Turns rotate the rig around global Y (negative yaw right, positive yaw left). To avoid swinging around the physical tracking origin, the rig compensates XZ translation so turns pivot around the current horizontal tracked head position. Physical head rotations, lean, crouch, and room-scale translations remain native. Virtual locomotion changes the rig, not the XR camera.

## 6. Add a Rhino / architectural model later

1. Export GLB/glTF (Y-up, floor at Y=0, sensible origin, preferably GLB with embedded textures). If Rhino's exporter converts millimeters into glTF meters, select the **exported** units, not the Rhino document units. glTF convention is meters.
2. Create `assets/` beside `index.html` and add `architecture.glb`. For glTF with separate buffers/textures, include all referenced relative files in the same layout.
3. Edit `js/config.js` and commit changes:

```js
modelURL: './assets/architecture.glb',
modelUnits: 'full-size-m',  // choose the correct option below
modelOffsetM: { x: 0, y: 0, z: 0 },
hideDemoOnModelLoad: true,
```

| Actual exported coordinate units | `modelUnits` | Direct world multiplier at 1:70 |
|---|---|---:|
| physical 1:70 miniature in meters | `physical-model-m` | 70 |
| physical 1:70 miniature in millimeters | `physical-model-mm` | 0.07 |
| full-size architectural meters | `full-size-m` | 1 |
| full-size architectural millimeters | `full-size-mm` | 0.001 |

Internally the wrapper multiplier is the direct world multiplier divided by the model root's scale. `modelOffsetM` and `spawn` are full-size world meters. Ensure the model floor is Y=0 after offset, check the door height, and set the spawn facing an accessible route (yaw radians, -Z is forward at zero yaw). The loader supports ordinary GLB/GLTF; compressed Draco/KTX2 assets need additional decoders not included. The demo has no collision, gravity, stair or navmesh physics, so it is a free walkthrough and can pass through walls or off the ground. This is intentional for a gesture proof of concept, not a production building navigation system.

## 7. Project structure

```
index.html             Static UI, pinned Three.js import map
style.css              Responsive desktop / Quest Browser page
js/config.js           Scale, speeds, thresholds, model loading settings
js/scale.js            Pure unit conversion and estimated floor math
js/gestures.js         Shared hysteretic gesture engine
js/locomotion.js       Pure horizontal move and head-pivot turn math
js/desktop-hands.js    Lazy MediaPipe 0.10.21, camera, landmarks
js/xr-hands.js         Native XRHand / XRFrame.getJointPose, joint markers
js/scene.js            Test scene and optional GLB/GLTF loader
js/hud.js              Small VR status overlay
js/main.js             Renderer animation loop, session lifecycle, UI
package.json           Optional local test command (no dependencies)
tests/core.test.js     Automated synthetic-joint and math tests
README.md              Setup and testing documentation
.nojekyll              Static Pages publishing marker
```

All local paths are relative, so `/REPOSITORY/` deployment works. No `/assets` or `/js` absolute paths. Three.js is pinned to 0.180.0; MediaPipe JS and WASM to 0.10.21 and the hand model to float16 revision 1. The test scene uses simple primitives, shared materials, no shadows or postprocessing, and two instanced hand-marker meshes. Renderer pixel ratio is capped on desktop, XR framebuffer factor is 1, and foveation is requested at maximum when supported. Actual headset FPS is unknown until hardware testing. The loop uses `renderer.setAnimationLoop()` for both modes; camera streams and inference instances close on stop or VR entry; XR resources and renderer are cleaned up when leaving the page.

## 8. Verification and checklist

Optional developer tests, with Node.js 18+ already installed: `npm test` or `node --test tests/*.test.js`. No package installation needed. These tests exercise synthetic joint positions and locomotion/scale math; they do not emulate a camera or headset.

| # | Check | Verification status |
|---|---|---|
| 1 | GitHub Pages link loads on desktop | Pending deployment and live browser test |
| 2 | Webcam landmarks visible | Pending live webcam test |
| 3 | Desktop gestures move, turn, and stop | Shared engine passes synthetic tests; live camera pending |
| 4 | Same HTTPS address loads in Quest | Pending Quest 3 |
| 5 | Enter VR starts immersive session | Pending Quest 3 |
| 6 | Native XR joints drive gestures | Adapter implemented; pending Quest 3 |
| 7 | Release and tracking loss stop movement | Shared engine passes synthetic tests; live inputs pending |
| 8 | Natural first-person head tracking | Rig math passes tests; actual stereo/pose pending Quest 3 |
| 9 | 1:70 conversion consistent | Automated conversion tests passed |
| 10 | Exiting VR restores desktop with no critical errors | Lifecycle implemented; pending live Quest 3 test |

Development verification: all 19 Node tests passed; all JS modules passed syntax checks. The development container could not resolve the CDN host, so the complete live browser rendering and CDN responses could not be verified here. No GitHub repository was created or published and no Quest 3 hardware was available. The supplied project is implemented, not hardware-certified. Test the published link before relying on it for a presentation, especially the ring/pinky distinction, headset/browser permission prompts, session exit, and live FPS.

## 9. Reference documentation

- Three.js WebXRManager: https://threejs.org/docs/#api/en/renderers/webxr/WebXRManager
- MDN WebXR geometry and reference spaces: https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API/Geometry
- MDN XRFrame.getJointPose: https://developer.mozilla.org/en-US/docs/Web/API/XRFrame/getJointPose
- Google MediaPipe hand landmarks Web guide: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js
- GitHub Pages publishing: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
