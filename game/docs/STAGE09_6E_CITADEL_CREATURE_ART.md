# Stage 09.6E


## 2026-12-06 | Stage 09.6E — Winter Citadel creature and collector artwork (v0.9.5-map.7)

- Added five individually cropped 544×544 transparent WebP battle sprites and five 420×630 gold-framed collector cards for Citadel Snowguard, Frozen Spellweaver, Ironfrost Colossus, Pale Royal Duelist and The Winter Crown. Source is a generated five-creature sheet with alpha cleanup and separated silhouettes. Collector cards use the existing Shattered Glacier environment as an interim backdrop. The dedicated Citadel environment and Ironfrost Helm / Winter Crown Plate illustrations remain outstanding; the cave is not playable yet. Existing placeholder art remains as resilient fallback. No original artwork files modified.
- Canonical IDs, names, stats, sequential victory-only unlocks, rewards and gameplay preserved. Frontier Citadel art status marked premium. No save or migration changes; schema 27.
- Node 22.16.0 full reconstructed regression 344/344 pass. First full run caught an obsolete assertion requiring Citadel placeholder art; replaced it with independent Citadel premium sprite and fallback assertions. Added Citadel collector route tests; live HTTP verifies exact new WebP bytes and MIME type. All 415 previous artwork files byte-identical. Three original historical tests absent from reconstruction and actual Windows visual/gameplay review remain pending.
- Standing design: no level gates on normal map encounters; class change optional, at level 50 after reaching midpoint, quest + exceptionally difficult boss + class-change item. Never require class change for map completion or Demon Trials. Demon Trials at map end supply required star materials, no Gold-only stars. Continue all four logs.
- Next: dedicated Winter Citadel fortress battlefield, Ironfrost Helm and Winter Crown Plate artwork; then playable optional Cavern of Ascension and class advancement. Intermediate cumulative checkpoint; no install requested.
