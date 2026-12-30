# PROJECT: LOST WORLD — AAA Technical Blueprint

## Product target

A PC-exclusive, single-player-first survival adventure with the visual ambition of a top-tier AAA open-world game. The target is a quality bar, not a claim that this small project can reproduce another studio's proprietary game or production scale. The game keeps its own identity: a vast, hostile forest at night, wildlife, abandoned facilities, exploration, survival and optional co-op.

## Non-negotiable principles

1. **Visual quality is protected.** PC only: no mobile renderer, touch UI, or mobile-specific compromises. Quality presets may scale cost, but Ultra is the reference image.
2. **Performance is a budget, not a visual style.** Profile CPU, GPU, memory, streaming and frame pacing before reducing visual fidelity.
3. **Physical world first.** Every solid structure has collision matching its visible geometry. No walking through walls, floors, rocks or closed doors.
4. **Build systems, not one-off effects.** Lighting, weather, foliage, materials, streaming, AI and interaction are independent testable systems.
5. **No fake milestones.** A feature is complete only after it works in a packaged build and passes a repeatable test.
6. **Original IP.** Use original environments, assets, code and audio; use other AAA games only as quality references.

## Engine direction

### Target: Unreal Engine 5

The current Three.js/Vite build is a prototype and should remain a playable reference until a vertical slice in Unreal proves the new foundation. Do not attempt a blind one-shot port.

UE5 systems to evaluate and adopt selectively:
- Nanite for suitable high-detail static environment meshes.
- Lumen for dynamic global illumination and reflections, with hardware/software settings validated against target GPUs.
- Virtual Shadow Maps for detailed dynamic shadows.
- World Partition and Data Layers for large-world streaming and state.
- PCG Framework for authored-plus-procedural forest distribution.
- Niagara for rain, mist, dust, insects and environmental effects.
- Chaos for rigid-body physics and physical interaction.
- Animation Blueprints, Control Rig and motion matching where they improve locomotion and creatures.
- MetaSounds and audio attenuation/occlusion for spatial forest sound.
- Gameplay Ability System only if the complexity of survival abilities/status effects justifies it.

Engine features are not magic switches: each must be profiled in a representative scene and have fallback settings.

## Rendering and art direction

### Reference target: Ultra PC
- Physically based materials with consistent real-world scale and calibrated roughness/metalness.
- High-resolution, authored texture sets with normal, roughness, AO and displacement/detail where useful.
- Nanite-quality rocks, trunks, roots, cliffs and abandoned architecture where appropriate.
- Dense layered vegetation: canopy, understory, shrubs, ferns, grass, leaf litter and fallen branches.
- Wind response at multiple scales; local player/animal interaction with foliage.
- Physically plausible sun/moon and sky, volumetric clouds/fog, local fog volumes and weather transitions.
- Wetness response: darkened albedo, roughness change, droplets and puddles after rain.
- High-quality contact shadows, indirect light, reflections and temporal stability.
- Cinematic post-processing kept restrained: no persistent blur, heavy chromatic aberration or excessive bloom.

### Visual acceptance tests
- Still frames are not enough: test camera pans, fast movement, foliage motion, rain and transitions for ghosting, shimmer and exposure pumping.
- Inspect near, mid and far distances in the same scene.
- Validate day, dusk, night, clear weather, fog and rain.
- Compare screenshots at the same resolution, camera, exposure and settings.
- Preserve readable navigation at night; darkness must be atmospheric, not a visibility bug.

## World and gameplay systems

- Large forest biome assembled from hand-authored landmarks plus controlled procedural variation.
- World streaming with predictable memory limits and no visible pop-in in normal traversal.
- Cabin/interior, abandoned research site, ranger infrastructure, tunnels, caves, rivers and ravines.
- Player controller with slope handling, step height, crouch, sprint, swimming and collision sweeps.
- Interaction traces with clear affordances and consistent range.
- Inventory, equipment, crafting, resources, status effects, save/load and checkpoint recovery.
- Wildlife with perception, hearing, scent/visibility abstractions, schedules, territory, fleeing and defensive behavior.
- Dynamic weather and time-of-day that affect visibility, sound, traversal and animal activity.
- Optional co-op only after authoritative simulation, replication, persistence and reconnect behavior are tested.

## Performance strategy

- Establish target PC tiers and measurable frame-time budgets before content production.
- Use Unreal Insights, GPU Visualizer and RenderDoc captures to identify bottlenecks.
- Profile CPU game thread, render thread, GPU, VRAM, system RAM, shader compilation and storage streaming separately.
- Use HLOD, Nanite, instancing, foliage culling, occlusion, virtual textures and streaming based on measured benefit.
- Build scalable presets: Low, Medium, High, Epic and Custom. Ultra is the visual reference; scalability must not alter gameplay.
- Test sustained play in the densest forest and worst weather, not only empty scenes.

## Development sequence

### Phase 0 — Stabilize the prototype
- Fix movement and collision defects.
- Make save/load resilient to invalid or outdated state.
- Keep the current web build as a reference, not the final AAA engine.
- Record known limitations and reproducible tests.

### Phase 1 — Unreal foundation
- Create a clean UE5 PC project with source control and reproducible packaging.
- Set up input, player controller, camera, collision channels, interaction interface and save framework.
- Create a small test map with a cabin, forest edge, rocks, slope and interior.
- Establish target hardware and baseline profiling captures.

### Phase 2 — Visual vertical slice
- Build one polished forest clearing and cabin approach.
- Implement final-quality materials, foliage, lighting, weather, audio and a short traversal loop.
- Validate temporal stability and performance under all target weather/time conditions.
- Do not expand the world until this slice meets the art and performance bar.

### Phase 3 — Core survival loop
- Inventory, resource gathering, crafting, shelter, health/status, wildlife and progression.
- Add caves, rivers, abandoned structures and more biomes only after the loop is fun and stable.

### Phase 4 — World production
- World Partition, biome tooling, landmark pipeline, procedural dressing, streaming and optimization.
- Expand content with repeatable asset and QA standards.

### Phase 5 — Multiplayer
- Dedicated authoritative server model, replication, lobby/invite codes, reconnect, persistence, anti-cheat boundaries and spatial voice.
- Multiplayer is not considered implemented until two separate clients pass synchronization, disconnect and recovery tests.

## Definition of done

A system is not done because it compiles or appears in a screenshot. It must:
- build/package cleanly;
- run in a fresh install;
- have a reproducible functional test;
- handle save/load and recovery where applicable;
- pass performance checks in a representative worst-case scene;
- have known limitations documented.

## Immediate next engineering priorities

1. Eliminate cabin/world collision bypasses and test spawn/load overlap.
2. Add reusable world-collider definitions rather than hard-coded movement exceptions.
3. Add automated checks for collision geometry and save restoration.
4. Preserve the current prototype while preparing a separate Unreal vertical-slice project.
5. Do not spend time polishing temporary Three.js effects that will be discarded during the engine transition.
