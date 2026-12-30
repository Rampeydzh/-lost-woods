# Forest graphics review stage

Base: upstream main f8f6ddb3d82e4aeecaea583f5fc79b286e760ed0, freshly fetched 2026-12-31 (Asia/Bishkek). Main and production are unchanged. Do not merge or deploy this stage automatically.

## Changes to review

- Actual 3D vegetation geometry and local CC0 PBR bark, fir cutout atlas, forest soil and moss. Sources/checksums: scripts/forest-assets.json. Local texture files avoid runtime external texture requests.
- Sector-level geometry LOD, shared foliage wind and conservative bounds. Trail dressing uses instancing for ferns, grass, gravel, broken twigs, fir saplings and windfall trunks/end grain. Continuous terrain-following trail replaces circular patches.
- Character loft anatomy and hands/fabric from the earlier unintegrated graphics stage. First-person arms remain camera-mounted. This is procedural work, not a scanned AAA character. Wildlife models were not rebuilt in this stage.
- Removed floating cyan/magenta fireflies, global neon point lights and resource plant point lights; mushrooms no longer emit coloured light. Weather clock/targets, mist update and lightning remain the upstream systems. Original NEON RAIN/ION STORM identifiers retained; fog only has a neutral palette change.
- High preset is direct renderer. SSAO/bloom allocated lazily for supported epic/ultra; software GPU detection bounds pixel resolution. Opt-in ?inspect=1 exposes read-only frame/render diagnostics. Flashlight remains a real spotlight.
- Menu/HUD cleanup is separable from world changes. A menu photo does not demonstrate rendered-world realism. Boot watchdog cannot reappear after ready/start. Browser build is not a PC installer.

## Checks

- 94 automated tests pass and npm run build passes, including static project checks, on the Vibe VM. Independent npm ci/build in an isolated local worktree also passes. GitHub Actions import job 52831116359 passes npm ci/build before committing source to this review branch.
- Deep comparison against freshly fetched main: all original tree data, rock collider data and interactable IDs/types/positions are identical. No survival, save, mission, map, journal or resource system was replaced.
- Desktop and mobile menu visually reviewed. Settings/START browser flow automation timed out; do not treat these as passed interaction tests.
- Initial gameplay launch reached one rendered frame on cloud SwiftShader: approximately 1.23 million triangles / 380 draw calls. Further render screenshot checks timed out. This does NOT establish smooth gameplay.
- Vite warns that the main JS chunk exceeds 500 kB.

## Integration gate

DRAFT REVIEW stage, not AAA-complete. Profile on hardware GPU; verify first-person arms, flashlight, all menus/saves, high/epic/ultra, day/night/weather, and inspect trail detail before integration. Reduce render cost and validate world screenshots/FPS. Do not use the menu photo as evidence for the game scene.

Not implemented: multiplayer, native installer, 10000 physical fragments, new fur system or AAA animal rebuild. No such functionality is claimed.
