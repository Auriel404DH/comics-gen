# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 208 files · ~104,563 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 986 nodes · 3315 edges · 39 communities (36 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `70dad0c5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- assetIpc.ts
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
- properties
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
- referenceSelection.ts
- buildPrompt.ts
- PromptPanel
- main/index.ts
- layoutPresetRepository.ts
- GeometryReferenceTools.tsx
- panelPromptContext.ts
- formatPanelPrompt.ts

## God Nodes (most connected - your core abstractions)
1. `Project` - 84 edges
2. `changeProject()` - 60 edges
3. `createProject()` - 60 edges
4. `makeFrame()` - 48 edges
5. `makePage()` - 46 edges
6. `showError()` - 43 edges
7. `vitest` - 41 edges
8. `DesktopBridge` - 34 edges
9. `panelAppearance()` - 33 edges
10. `flushProject()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `importProductionArt()` --calls--> `addVariant()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/frames/variantCommands.ts
- `prepare()` --calls--> `promptConfig()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/prompts/panelPromptContext.ts
- `prepare()` --calls--> `preparePrompt()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/prompts/promptHistory.ts
- `productionProject()` --calls--> `borderPreset()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelBorder.ts
- `productionProject()` --calls--> `curvedPanelPath()`  [EXTRACTED]
  tests/production/fixture.ts → src/features/pages/panelPath.ts

## Import Cycles
- None detected.

## Communities (39 total, 3 thin omitted)

### Community 0 - "assetIpc.ts"
Cohesion: 0.20
Nodes (12): registerAssetIpc(), resolveAsset(), decodeImage(), fake, fake, registerProjectIpc(), comicsRoot(), repository (+4 more)

### Community 1 - "changeProject"
Cohesion: 0.07
Nodes (68): react, EditorProperties(), importImage(), addPanelElement(), patchPanelElement(), PanelElements(), ReferenceEditor(), Thumb() (+60 more)

### Community 3 - "createProject"
Cohesion: 0.07
Nodes (68): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), createAutosave(), fixture() (+60 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.09
Nodes (41): konva, buildScene(), SceneDescription, ScenePanel, bindContentDragging(), drawLettering(), drawPanelElements(), drawScene() (+33 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.06
Nodes (72): LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, PolygonPointsEditor(), brokenLayout(), hostLayout() (+64 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.10
Nodes (43): BorderControls(), drawPanelBorder(), crop(), PanelControls(), patch(), PanelPathEditor(), active(), confirmCrop() (+35 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.07
Nodes (36): purgeTrash(), frame(), ruleLabels, ArtisticProfile, artisticProfileSchema, Frame, TrashItem, borderSchema (+28 more)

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

### Community 17 - "properties"
Cohesion: 0.10
Nodes (21): maxLength, pattern, type, maxItems, minItems, type, properties, frameId (+13 more)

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
Cohesion: 0.22
Nodes (12): Style, outputDirectory, sharedAction, sourceDirectory, escape(), image(), writeReview(), importArt() (+4 more)

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.16
Nodes (16): buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt(), collectPanelPromptContext(), PromptControls(), availableCorrections(), Correction, PromptHistoryView() (+8 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.25
Nodes (13): requireKnown(), coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots(), Registry, registry() (+5 more)

### Community 26 - "Project"
Cohesion: 0.08
Nodes (4): bridge, DesktopBridge, Asset, Project

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.24
Nodes (8): atomicWrite(), CheckpointRepository, copyAssets(), dirs, setup(), registerLibraryIpc(), ProjectRepository, Checkpoint

### Community 29 - "promptHistory.test.ts"
Cohesion: 0.26
Nodes (9): sharp, yazl, independentArchiveCopy(), config, registerArchiveIpc(), readProjectArchive(), dirs, validateArchivePath() (+1 more)

### Community 30 - "styleRepository.ts"
Cohesion: 0.26
Nodes (11): zod, loadBuiltInStyles(), directories, Entry, entrySchema, load(), registerStyleIpc(), root() (+3 more)

### Community 31 - "referenceSelection.ts"
Cohesion: 0.29
Nodes (8): labels, PromptReferencePicker(), Thumbnail(), continuityCandidates(), referenceInstructions, resolvePromptReferences(), selectReferenceIds(), PromptReference

### Community 32 - "buildPrompt.ts"
Cohesion: 0.42
Nodes (7): buildPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), promptConfig(), promptSource(), buildStoryPromptBundle()

### Community 33 - "PromptPanel"
Cohesion: 0.25
Nodes (8): preparePrompt(), promptRecordForImport(), PromptPanel(), accept(), copy(), persistDraft(), rebuild(), promptRecordSchema

### Community 34 - "main/index.ts"
Cohesion: 0.33
Nodes (5): electron, registerExportIpc(), createWindow(), ownsInstance, isAllowedDevReload()

### Community 36 - "GeometryReferenceTools.tsx"
Cohesion: 0.57
Nodes (6): geometrySignature(), attachGeometryReference(), createGeometryReference(), polygon(), GeometryReferenceTools(), create()

### Community 37 - "panelPromptContext.ts"
Cohesion: 0.39
Nodes (5): choices, FrameVisual, frameVisualKeys, frameVisualSchema, intensity

### Community 38 - "formatPanelPrompt.ts"
Cohesion: 0.57
Nodes (6): formatGeometry(), formatObservation(), formatPanelPrompt(), formatReferences(), join(), PanelPromptContext

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`?**
  _High betweenness centrality (0.261) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.06786941580756013 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.06590739357729648 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08743169398907104 - nodes in this community are weakly interconnected._
- **Should `suggestLayouts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05855263157894737 - nodes in this community are weakly interconnected._