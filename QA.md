# Verification record

## Passed

- Seed 1 reproduces terrain; different seeds produce different town layouts.
- Ordinary throttle/pitch controls rotate the aircraft and lift it from the runway.
- Low-speed stall drops the nose and produces negative vertical speed.
- Bank produces coordinated turns; rudder, throttle and gear respond.
- Eight successive swept gate-plane crossings score and open the supply briefing.
- The drop ceiling prevents releases above 400 ft; parachute gravity and drift resolve deliveries, accuracy scores, and all three zones advance the mission.
- A simulated physical runway contact grades Perfect, then braking stops the aircraft and opens the debrief. Good, Rough and Crash boundaries are also checked.
- High-speed water contact causes full damage, a tumble interval and crash debrief.
- Title, briefing, launch, pause/resume, restart, fuel exhaustion, keyboard, mouse stick and all four frozen scene initializations pass.
- All four scene render paths executed without exceptions; their images were visually inspected for the aircraft, terrain, gates/drop/threshold and complete HUD.
- The improvement pass adds an approach director, removes duplicate compass ticks, and requires actual gate-plane crossings. Affected scenes were rendered again.
- Four complete quality-82 JPEGs, each 1280 × 800 and less than 262144 bytes. Dimensions and format were verified with ImageMagick `identify` and JPEG signatures; the `file` command is not installed here.
- No `http://` or `https://` occurs anywhere under `game/`.
- Two runs of `main.ts` produced byte-identical output trees (`diff -r`) and identical stdout (`cmp`). Dossier schema, all 13 source modules, index and four packaged images were inspected. Temporary `out1` and `out2` were removed.
- `LICENSE` and `vendor/makefun-game.ts` remain unchanged.

## Environment restriction — not a browser test pass

The requested Chrome screenshots and interactive Chrome test could not run in this container. Starting `node serve.ts` fails with `listen EPERM` on both loopback and all-interface sockets. Direct headless Chrome also fails on forbidden IPC socket operations, including `setsockopt` and `shutdown`. No permissions were escalated and no sandbox restrictions were bypassed.

The delivered `screenshots/*.jpg` are renderer previews, not Chrome screenshots. They were produced by executing the actual game's deterministic drawing routines against a handwritten Canvas-command recorder, then rasterizing those recorded paths with the installed system rasterizer and converting to JPEG. This confirms scene composition but does not establish browser behavior, WebAudio output or browser text metrics.

The remaining verification is explicit: run `node capture.ts` on a host that permits Chrome and a loopback server, visually inspect those real browser captures, and play the sortie in desktop Chrome. The capture utility currently fails cleanly on the server restriction and leaves the delivered previews intact.
