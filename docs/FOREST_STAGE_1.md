# Forest and character graphics work in progress

Existing game and save format are preserved. This is not a completed AAA or photorealistic renderer.

Implemented: deterministic leaf/twig/trunk/grass geometry; photographed alpha-cutout fir sprays on bent crossing surfaces; sector geometry LOD with hysteresis; shared wind uniforms for all forest materials; local CC0 bark/soil/moss PBR maps with world-space moss blending; nearby canopy cutout shadows; more detailed face, fingers, thumbs and clothing; scene-attached first-person arms with corrected framing; honest wall-clock FPS measurement.

Reference: manager supplied a daytime photograph of dense conifer forest with moss, natural sun patches and shafts. The rejected first procedural pass had sparse crowns and open sleeves in frame. The revised work is still an approximation, not a match to the photograph.

Checks: `npm run build` runs unit tests, project contract checks and Vite build. `node scripts/fetch-forest-assets.mjs` restores the maps from recorded public sources and verifies file checksums. Save IDs, tree placements/radii and resource positions were compared with f8f6ddb before terrain APIs were left untouched. Browsers must also be checked: unit tests do not establish visual quality or FPS.

Assets: Poly Haven Bark Brown 02, Forest Floor, Fir Tree 01 twig atlas, CC0, https://polyhaven.com/license . AmbientCG Moss001, CC0 photogrammetry PBR maps, https://ambientcg.com/view?id=Moss001 . Exact URLs/checksums are in `scripts/forest-assets.json`. Assets are served locally, not fetched from third-party sites during play.

Limitations: no path tracing, true global illumination, volumetric sun shafts, new water reflection system, production character asset, or guarantee of stable FPS. The cloud test browser uses software SwiftShader, not representative of a gaming GPU. No public deployment is authorized yet. Existing river, wildlife, house and weather remain their existing implementations. Default expedition still begins at night, as before.
