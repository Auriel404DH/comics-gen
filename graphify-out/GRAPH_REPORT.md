# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 214 files · ~108,009 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 1007 nodes · 3396 edges · 40 communities (38 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `439e0c79`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- scriptIpc.ts
- changeProject
- ref_node_fs
- createProject
- buildScene.ts
- suggestLayouts.ts
- panelLayout.ts
- projectSchema.ts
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
- production.spec.ts
- vite
- PromptPanel.tsx
- libraryIpc.ts
- Project
- caption
- projectArchive.ts
- promptHistory.test.ts
- styleRepository.ts
- EditorProperties.tsx
- createProject
- lockedLayouts.ts
- LayoutSuggestions.tsx
- partitionPanels.ts
- type
- generationDefaults
- textId
- variantId

## God Nodes (most connected - your core abstractions)
1. `Project` - 85 edges
2. `changeProject()` - 62 edges
3. `createProject()` - 61 edges
4. `makeFrame()` - 50 edges
5. `makePage()` - 48 edges
6. `showError()` - 43 edges
7. `vitest` - 42 edges
8. `DesktopBridge` - 34 edges
9. `panelAppearance()` - 33 edges
10. `flushProject()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `productionProject()` --calls--> `curvedPanelPath()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelPath.ts
- `productionProject()` --calls--> `createProject()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makeFrame()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makePage()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `exportProduction()` --calls--> `planExport()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/export/exportPlan.ts

## Import Cycles
- None detected.

## Communities (40 total, 2 thin omitted)

### Community 0 - "scriptIpc.ts"
Cohesion: 0.14
Nodes (23): electron, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, registerExportIpc(), createWindow() (+15 more)

### Community 1 - "changeProject"
Cohesion: 0.08
Nodes (55): konva, react, bindContentDragging(), bindLetteringTransform(), bindTailHandle(), bindPanelTransform(), commit(), quantize() (+47 more)

### Community 3 - "createProject"
Cohesion: 0.05
Nodes (66): additionalProperties, required, $schema, type, transferTextToScript(), LetteringProperties(), patch(), buildScenarioPrompt() (+58 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.09
Nodes (36): animateScene(), atmosphere(), moveLayer(), particles(), names, motionAt(), particleAt(), phaseAt() (+28 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.14
Nodes (28): brokenLayout(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode, Pair, popupPosition() (+20 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.16
Nodes (25): PanelControls(), patch(), PanelPathEditor(), rememberLayout(), restorePreviousLayout(), setPanelLocked(), applyLayout(), cropGeometry() (+17 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.11
Nodes (23): addPanelElement(), patchPanelElement(), PanelElements(), borderSchema, cropBasisSchema, cropSchema, elementSchema, PanelElement (+15 more)

### Community 8 - "properties"
Cohesion: 0.10
Nodes (21): items, type, properties, negativeRules, referenceRequirements, rules, specification, version (+13 more)

### Community 9 - "properties"
Cohesion: 0.11
Nodes (18): anyOf, maxLength, pattern, type, minItems, type, properties, baseExchangeRevision (+10 more)

### Community 10 - "type"
Cohesion: 0.13
Nodes (22): items, type, items, maxItems, minItems, type, additionalProperties, properties (+14 more)

### Community 11 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, electron@45.8.2, @playwright/test@1.66.1, prettier@3.10.3, @testing-library/react@16.3.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react-dom@19.3.0 (+10 more)

### Community 12 - "properties"
Cohesion: 0.13
Nodes (15): type, type, type, details, idea, plot, setting, story (+7 more)

### Community 13 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, electron-squirrel-startup@1.0.1, @fontsource/comic-neue@5.3.1, konva@10.14.0, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2, sharp@0.35.6 (+8 more)

### Community 14 - "properties"
Cohesion: 0.12
Nodes (17): type, maxLength, pattern, type, type, additionalProperties, required, type (+9 more)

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

### Community 22 - "production.spec.ts"
Cohesion: 0.15
Nodes (20): BorderControls(), drawPanelBorder(), borderNames, borderPoints(), borderPreset(), effectiveBorder(), PanelBorder, outputDirectory (+12 more)

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.08
Nodes (52): geometrySignature(), buildPrompt(), generationReferences(), selectReferences(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt(), formatGeometry() (+44 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.19
Nodes (13): atomicWrite(), requireKnown(), coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots(), Registry (+5 more)

### Community 26 - "Project"
Cohesion: 0.05
Nodes (11): createAutosave(), bridge, DesktopBridge, LibraryStyle, ProjectCard, ScriptOwner, Window, Asset (+3 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.21
Nodes (8): CheckpointRepository, copyAssets(), dirs, setup(), LayoutPresetRepository, registerLibraryIpc(), ProjectRepository, Checkpoint

### Community 29 - "promptHistory.test.ts"
Cohesion: 0.28
Nodes (8): sharp, yazl, config, readProjectArchive(), dirs, validateArchivePath(), writeProjectArchive(), directories

### Community 30 - "styleRepository.ts"
Cohesion: 0.27
Nodes (10): zod, loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root(), stagedExamples (+2 more)

### Community 31 - "EditorProperties.tsx"
Cohesion: 0.11
Nodes (40): LoopControls(), effect(), update(), EditorProperties(), crop(), importImage(), active(), confirmCrop() (+32 more)

### Community 32 - "createProject"
Cohesion: 0.22
Nodes (18): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), fixture(), fixture() (+10 more)

### Community 33 - "lockedLayouts.ts"
Cohesion: 0.25
Nodes (19): convexHull(), half(), cross(), edgesCross(), layoutPolygon(), offsetPolygon(), onEdge(), simplePolygon() (+11 more)

### Community 34 - "LayoutSuggestions.tsx"
Cohesion: 0.22
Nodes (12): LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, PolygonPointsEditor(), captureLayout(), cutContour() (+4 more)

### Community 35 - "partitionPanels.ts"
Cohesion: 0.22
Nodes (12): Point, bounds(), clip(), dividerOption(), dividerOptions(), partitionPanels(), partitionRegion(), divide() (+4 more)

### Community 36 - "type"
Cohesion: 0.28
Nodes (9): items, type, items, type, maxLength, pattern, type, assetIds (+1 more)

### Community 37 - "generationDefaults"
Cohesion: 0.40
Nodes (5): additionalProperties, properties, required, type, generationDefaults

### Community 38 - "textId"
Cohesion: 0.50
Nodes (4): textId, maxLength, pattern, type

### Community 39 - "variantId"
Cohesion: 0.50
Nodes (4): variantId, maxLength, pattern, type

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `createProject`, `type`, `properties`, `properties`?**
  _High betweenness centrality (0.281) - this node is a cross-community bridge._
- **Should `scriptIpc.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14268292682926828 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`, `type`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.07839506172839507 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.05083986562150056 - nodes in this community are weakly interconnected._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08563134978229318 - nodes in this community are weakly interconnected._