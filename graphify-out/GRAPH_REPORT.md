# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 224 files · ~117,974 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 1043 nodes · 3505 edges · 35 communities (31 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `761de147`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- libraryIpc.ts
- changeProject
- ref_node_fs
- createProject
- buildScene.ts
- suggestLayouts.ts
- panelBorder.ts
- panelEngineSchema.ts
- properties
- properties
- type
- devDependencies
- properties
- dependencies
- properties
- package.json
- compilerOptions
- production.spec.ts
- requestedFrameRange
- forge.config.ts
- scripts
- create-icon.cjs
- styleRepository.ts
- vite
- PromptPanel.tsx
- libraryIpc.ts
- Project
- caption
- projectArchive.ts
- LoopControls.tsx
- projectSchema.ts
- artisticProfileSchema.ts
- main/index.ts
- properties
- layoutPresetRepository.ts

## God Nodes (most connected - your core abstractions)
1. `Project` - 87 edges
2. `changeProject()` - 62 edges
3. `createProject()` - 61 edges
4. `makeFrame()` - 51 edges
5. `makePage()` - 49 edges
6. `vitest` - 45 edges
7. `showError()` - 43 edges
8. `DesktopBridge` - 38 edges
9. `panelAppearance()` - 33 edges
10. `flushProject()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `productionProject()` --calls--> `borderPreset()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelBorder.ts
- `productionProject()` --calls--> `curvedPanelPath()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelPath.ts
- `productionProject()` --calls--> `createProject()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makeFrame()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makePage()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (35 total, 4 thin omitted)

### Community 0 - "libraryIpc.ts"
Cohesion: 0.15
Nodes (23): electron, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, createWindow(), ownsInstance (+15 more)

### Community 1 - "changeProject"
Cohesion: 0.06
Nodes (84): react, LoopControls(), effect(), update(), EditorProperties(), crop(), importImage(), ExportDialog() (+76 more)

### Community 3 - "createProject"
Cohesion: 0.06
Nodes (72): vitest, fixture(), addVariant(), setActiveVariant(), layoutLettering(), fixture(), fixture(), fixture() (+64 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.06
Nodes (61): konva, animateScene(), atmosphere(), moveLayer(), particles(), motionAt(), particleAt(), phaseAt() (+53 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.05
Nodes (79): LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, PolygonPointsEditor(), brokenLayout(), hostLayout() (+71 more)

### Community 6 - "panelBorder.ts"
Cohesion: 0.33
Nodes (7): BorderControls(), drawPanelBorder(), borderNames, borderPoints(), borderPreset(), effectiveBorder(), PanelBorder

### Community 7 - "panelEngineSchema.ts"
Cohesion: 0.22
Nodes (10): PanelPathEditor(), curvedPanelPath(), borderSchema, cropBasisSchema, cropSchema, elementSchema, PanelElement, PanelPath (+2 more)

### Community 8 - "properties"
Cohesion: 0.08
Nodes (26): additionalProperties, properties, required, type, items, type, properties, generationDefaults (+18 more)

### Community 9 - "properties"
Cohesion: 0.09
Nodes (22): additionalProperties, anyOf, maxLength, pattern, type, minItems, type, properties (+14 more)

### Community 10 - "type"
Cohesion: 0.18
Nodes (18): items, items, type, items, items, additionalProperties, maxLength, pattern (+10 more)

### Community 11 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, electron@45.8.2, @playwright/test@1.66.1, prettier@3.10.3, @testing-library/react@16.3.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react-dom@19.3.0 (+10 more)

### Community 12 - "properties"
Cohesion: 0.12
Nodes (17): type, type, type, type, assetIds, details, idea, plot (+9 more)

### Community 13 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, electron-squirrel-startup@1.0.1, @fontsource/comic-neue@5.3.1, konva@10.14.0, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2, sharp@0.35.6 (+8 more)

### Community 14 - "properties"
Cohesion: 0.11
Nodes (19): type, type, maxLength, pattern, type, type, additionalProperties, required (+11 more)

### Community 15 - "package.json"
Cohesion: 0.12
Nodes (15): allowScripts, electron-winstaller@5.4.4, author, description, @electron-forge/cli@8.1.2, @types/react@19.3.4, typescript@7.1.2, license (+7 more)

### Community 16 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+5 more)

### Community 17 - "production.spec.ts"
Cohesion: 0.20
Nodes (14): Style, outputDirectory, productionProject(), sharedAction, sourceDirectory, escape(), image(), writeReview() (+6 more)

### Community 18 - "requestedFrameRange"
Cohesion: 0.15
Nodes (13): exclusiveMinimum, maximum, type, exclusiveMinimum, maximum, type, max, min (+5 more)

### Community 19 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 20 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, make, pretest:e2e, pretest:production, start, test, test:dev (+5 more)

### Community 21 - "create-icon.cjs"
Cohesion: 0.33
Nodes (5): dib, fs, head, mask, pixels

### Community 22 - "styleRepository.ts"
Cohesion: 0.23
Nodes (13): zod, installBuiltInReferences(), loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root() (+5 more)

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.07
Nodes (59): geometrySignature(), buildPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt() (+51 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.18
Nodes (12): coverAsset(), listProjectCards(), projectCard(), readCover(), hasManifest(), scanProjects(), bridge, Checkpoint (+4 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.17
Nodes (13): yazl, atomicWrite(), CheckpointRepository, copyAssets(), dirs, setup(), registerLibraryIpc(), readProjectArchive() (+5 more)

### Community 29 - "LoopControls.tsx"
Cohesion: 0.47
Nodes (4): names, FrameLoop, LoopEffect, loopSchema

### Community 30 - "projectSchema.ts"
Cohesion: 0.12
Nodes (18): assetSchema, frameSchema, id, lettering, number, pageSchema, rect, safePath (+10 more)

### Community 31 - "artisticProfileSchema.ts"
Cohesion: 0.50
Nodes (3): ruleLabels, ArtisticProfile, artisticProfileSchema

### Community 32 - "main/index.ts"
Cohesion: 0.13
Nodes (11): sharp, registerExportIpc(), registerLoopExportIpc(), fake, options, createLoopExportJob(), options, populated() (+3 more)

### Community 38 - "properties"
Cohesion: 0.10
Nodes (21): maxLength, pattern, type, maxItems, minItems, type, properties, frameId (+13 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`?**
  _High betweenness centrality (0.245) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.056071964017991006 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.05894488653109343 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06426182513139035 - nodes in this community are weakly interconnected._
- **Should `suggestLayouts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.054212454212454214 - nodes in this community are weakly interconnected._