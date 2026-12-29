# Graph Report - comics-gen  (2026-12-29)

## Corpus Check
- 236 files · ~125,283 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 1092 nodes · 3708 edges · 35 communities (31 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 25 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8f303a3a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- libraryIpc.ts
- changeProject
- ref_node_fs
- createProject
- buildScene.ts
- suggestLayouts.ts
- Actions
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
- scenarioId
- frameId
- id
- main/index.ts
- properties
- layoutPresetRepository.ts

## God Nodes (most connected - your core abstractions)
1. `Project` - 96 edges
2. `changeProject()` - 71 edges
3. `createProject()` - 62 edges
4. `makeFrame()` - 52 edges
5. `makePage()` - 50 edges
6. `showError()` - 46 edges
7. `vitest` - 46 edges
8. `DesktopBridge` - 38 edges
9. `flushProject()` - 34 edges
10. `App()` - 33 edges

## Surprising Connections (you probably didn't know these)
- `importProductionArt()` --calls--> `addVariant()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/frames/variantCommands.ts
- `productionProject()` --calls--> `borderPreset()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelBorder.ts
- `productionProject()` --calls--> `curvedPanelPath()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelPath.ts
- `productionProject()` --calls--> `createProject()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makeFrame()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (35 total, 4 thin omitted)

### Community 0 - "libraryIpc.ts"
Cohesion: 0.16
Nodes (21): electron, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, createWindow(), ownsInstance (+13 more)

### Community 1 - "changeProject"
Cohesion: 0.05
Nodes (90): react, LoopControls(), effect(), update(), EditorProperties(), crop(), importImage(), FrameLettering() (+82 more)

### Community 2 - "ref_node_fs"
Cohesion: 0.21
Nodes (4): @playwright/test, sharp, dirs, enterWorkbench()

### Community 3 - "createProject"
Cohesion: 0.06
Nodes (75): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), createAutosave(), ProjectTrash() (+67 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.06
Nodes (55): konva, animateScene(), atmosphere(), moveLayer(), particles(), names, motionAt(), particleAt() (+47 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.07
Nodes (60): brokenLayout(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode, Pair, popupPosition() (+52 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.06
Nodes (72): BorderControls(), drawPanelBorder(), LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, PanelControls() (+64 more)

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

### Community 17 - "production.spec.ts"
Cohesion: 0.25
Nodes (13): outputDirectory, productionProject(), sharedAction, sourceDirectory, escape(), image(), writeReview(), exportProduction() (+5 more)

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
Cohesion: 0.17
Nodes (16): zod, installBuiltInReferences(), loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root() (+8 more)

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.06
Nodes (68): geometrySignature(), buildPrompt(), buildStyleTestPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage() (+60 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.31
Nodes (9): requireKnown(), coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots(), hasManifest(), scanProjects() (+1 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.16
Nodes (14): yazl, atomicWrite(), CheckpointRepository, copyAssets(), dirs, setup(), registerLibraryIpc(), readProjectArchive() (+6 more)

### Community 29 - "scenarioId"
Cohesion: 0.40
Nodes (5): scenarioId, description, maxLength, pattern, type

### Community 30 - "frameId"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, frameId

### Community 31 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

### Community 32 - "main/index.ts"
Cohesion: 0.14
Nodes (10): registerExportIpc(), registerLoopExportIpc(), fake, options, createLoopExportJob(), options, populated(), LoopExportOptions (+2 more)

### Community 38 - "properties"
Cohesion: 0.12
Nodes (17): maxItems, minItems, type, properties, frames, templateId, text, textId (+9 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.05275482093663912 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.05677728908436625 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`, `id`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06155950752393981 - nodes in this community are weakly interconnected._
- **Should `suggestLayouts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07333333333333333 - nodes in this community are weakly interconnected._