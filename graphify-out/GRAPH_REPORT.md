# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 223 files · ~112,469 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 1042 nodes · 3499 edges · 39 communities (36 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `81e98203`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- libraryIpc.ts
- changeProject
- ref_node_fs
- createProject
- buildScene.ts
- suggestLayouts.ts
- panelLayout.ts
- EditorProperties.tsx
- properties
- properties
- type
- devDependencies
- properties
- dependencies
- properties
- package.json
- compilerOptions
- frameId
- requestedFrameRange
- forge.config.ts
- scripts
- create-icon.cjs
- vite
- PromptPanel.tsx
- libraryIpc.ts
- Project
- caption
- projectArchive.ts
- projectSchema.ts
- pageCommands.ts
- main/index.ts
- lockedLayouts.ts
- LayoutSuggestions.tsx
- partitionPanels.ts
- panelSafety.ts
- properties
- layoutPresetRepository.ts
- scenarioId
- id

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
- `exportProduction()` --calls--> `planExport()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/export/exportPlan.ts
- `importProductionArt()` --calls--> `addVariant()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/frames/variantCommands.ts
- `productionProject()` --calls--> `createProject()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makeFrame()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makePage()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (39 total, 3 thin omitted)

### Community 0 - "libraryIpc.ts"
Cohesion: 0.18
Nodes (20): independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, registerArchiveIpc(), registerLibraryIpc(), requireKnown() (+12 more)

### Community 1 - "changeProject"
Cohesion: 0.08
Nodes (53): react, ReferenceEditor(), Thumb(), hitPanel(), labels, ProjectHome(), changeStatus(), refresh() (+45 more)

### Community 2 - "ref_node_fs"
Cohesion: 0.15
Nodes (5): @playwright/test, sharp, options, dirs, fake

### Community 3 - "createProject"
Cohesion: 0.07
Nodes (67): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), createAutosave(), fixture() (+59 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.07
Nodes (44): konva, animateScene(), atmosphere(), moveLayer(), particles(), names, motionAt(), particleAt() (+36 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.14
Nodes (28): brokenLayout(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode, Pair, popupPosition() (+20 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.20
Nodes (18): BorderControls(), PanelControls(), patch(), PolygonPointsEditor(), rememberLayout(), restorePreviousLayout(), setPanelLocked(), applyLayout() (+10 more)

### Community 7 - "EditorProperties.tsx"
Cohesion: 0.10
Nodes (37): LoopControls(), effect(), update(), EditorProperties(), crop(), importImage(), coverFit(), active() (+29 more)

### Community 8 - "properties"
Cohesion: 0.08
Nodes (26): additionalProperties, properties, required, type, items, type, properties, generationDefaults (+18 more)

### Community 9 - "properties"
Cohesion: 0.11
Nodes (17): additionalProperties, anyOf, maxLength, pattern, type, minItems, type, properties (+9 more)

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
Cohesion: 0.13
Nodes (15): type, type, type, additionalProperties, required, type, description, exampleAssetIds (+7 more)

### Community 15 - "package.json"
Cohesion: 0.12
Nodes (15): allowScripts, electron-winstaller@5.4.4, author, description, @electron-forge/cli@8.1.2, @types/react@19.3.4, typescript@7.1.2, license (+7 more)

### Community 16 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+5 more)

### Community 17 - "frameId"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, frameId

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

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.07
Nodes (62): useAsset(), buildPrompt(), generationReferences(), selectReferences(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt(), formatGeometry() (+54 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.22
Nodes (10): coverAsset(), listProjectCards(), projectCard(), readCover(), hasManifest(), scanProjects(), bridge, LibraryStyle (+2 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.16
Nodes (13): yazl, atomicWrite(), CheckpointRepository, copyAssets(), dirs, setup(), readProjectArchive(), dirs (+5 more)

### Community 30 - "projectSchema.ts"
Cohesion: 0.05
Nodes (54): zod, drawPanelBorder(), PanelPathEditor(), borderNames, borderPoints(), borderPreset(), effectiveBorder(), curvedPanelPath() (+46 more)

### Community 31 - "pageCommands.ts"
Cohesion: 0.53
Nodes (6): addFrame(), addPage(), moveFrame(), reorderPages(), ProjectSidebar(), View

### Community 32 - "main/index.ts"
Cohesion: 0.11
Nodes (13): electron, registerExportIpc(), registerLoopExportIpc(), fake, options, createLoopExportJob(), populated(), createWindow() (+5 more)

### Community 33 - "lockedLayouts.ts"
Cohesion: 0.23
Nodes (19): convexHull(), half(), cross(), edgesCross(), layoutPolygon(), offsetPolygon(), onEdge(), simplePolygon() (+11 more)

### Community 34 - "LayoutSuggestions.tsx"
Cohesion: 0.27
Nodes (10): LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, captureLayout(), insidePanel(), panelCenter() (+2 more)

### Community 35 - "partitionPanels.ts"
Cohesion: 0.17
Nodes (16): scoreLayout(), Point, bounds(), clip(), dividerOption(), dividerOptions(), partitionPanels(), partitionRegion() (+8 more)

### Community 36 - "panelSafety.ts"
Cohesion: 0.36
Nodes (9): cropGeometry(), panelOrder(), contains(), distance(), geometry(), geometrySignature(), largestSafeRect(), panelSafety() (+1 more)

### Community 38 - "properties"
Cohesion: 0.12
Nodes (17): maxItems, minItems, type, properties, frames, templateId, text, textId (+9 more)

### Community 42 - "scenarioId"
Cohesion: 0.40
Nodes (5): scenarioId, description, maxLength, pattern, type

### Community 43 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.224) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.0848982785602504 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`, `id`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `ref_node_fs` be split into smaller, more focused modules?**
  _Cohesion score 0.14616755793226383 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.0661128418137764 - nodes in this community are weakly interconnected._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07355242566510173 - nodes in this community are weakly interconnected._