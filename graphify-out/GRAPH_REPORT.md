# Graph Report - comics-gen  (2026-12-29)

## Corpus Check
- 240 files · ~128,629 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 1108 nodes · 3785 edges · 37 communities (33 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 25 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7d75e215`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- projectStore.ts
- projectStore.ts
- ref_node_path
- model.ts
- buildScene.ts
- suggestLayouts.ts
- Actions
- uid
- properties
- properties
- type
- devDependencies
- properties
- dependencies
- properties
- package.json
- compilerOptions
- changeProject
- requestedFrameRange
- forge.config.ts
- scripts
- create-icon.cjs
- projectSchema.ts
- vite
- buildPrompt.ts
- promptHistory.test.ts
- Project
- caption
- main/index.ts
- styleRepository.ts
- bridge.ts
- registerLibraryIpc
- main/index.ts
- WizardWorkspace.tsx
- variantId
- StyleLibrary.tsx
- properties

## God Nodes (most connected - your core abstractions)
1. `Project` - 97 edges
2. `changeProject()` - 71 edges
3. `createProject()` - 62 edges
4. `makeFrame()` - 53 edges
5. `makePage()` - 51 edges
6. `vitest` - 47 edges
7. `showError()` - 46 edges
8. `DesktopBridge` - 38 edges
9. `flushProject()` - 34 edges
10. `App()` - 33 edges

## Surprising Connections (you probably didn't know these)
- `importProductionArt()` --calls--> `addVariant()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/frames/variantCommands.ts
- `refresh()` --indirect_call--> `showError()`  [INFERRED]
  src/features/styles/StyleLibrary.tsx → src/features/projects/projectStore.ts
- `exportProduction()` --calls--> `planExport()`  [EXTRACTED]
  tests/production/workflow.ts → src/features/export/exportPlan.ts
- `productionProject()` --calls--> `createProject()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts
- `productionProject()` --calls--> `makeFrame()`  [EXTRACTED]
  tests/production/fixture.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (37 total, 4 thin omitted)

### Community 0 - "projectStore.ts"
Cohesion: 0.16
Nodes (16): react, addPage(), reorderPages(), labels, ProjectHome(), changeStatus(), refresh(), autosave (+8 more)

### Community 1 - "projectStore.ts"
Cohesion: 0.26
Nodes (16): ProjectSaves(), run(), flushProject(), setProject(), save(), opened(), choose(), App() (+8 more)

### Community 2 - "ref_node_path"
Cohesion: 0.19
Nodes (6): @playwright/test, sharp, options, dirs, reopen(), enterWorkbench()

### Community 3 - "model.ts"
Cohesion: 0.06
Nodes (71): additionalProperties, required, $schema, type, vitest, fixture(), fixture(), fixture() (+63 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.05
Nodes (80): konva, animateScene(), atmosphere(), moveLayer(), particles(), motionAt(), particleAt(), phaseAt() (+72 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.06
Nodes (72): LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages, PolygonPointsEditor(), brokenLayout(), hostLayout() (+64 more)

### Community 7 - "uid"
Cohesion: 0.25
Nodes (10): fitLettering(), layoutLettering(), textOverflows(), transferTextToScript(), measureLettering(), paragraphLines(), Lettering, ScriptText (+2 more)

### Community 8 - "properties"
Cohesion: 0.08
Nodes (26): additionalProperties, properties, required, type, items, type, properties, generationDefaults (+18 more)

### Community 9 - "properties"
Cohesion: 0.11
Nodes (18): anyOf, maxLength, pattern, type, minItems, type, properties, baseExchangeRevision (+10 more)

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

### Community 17 - "changeProject"
Cohesion: 0.20
Nodes (23): LoopControls(), effect(), update(), EditorProperties(), crop(), importImage(), FrameLettering(), addPanelElement() (+15 more)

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

### Community 22 - "projectSchema.ts"
Cohesion: 0.05
Nodes (48): names, BorderControls(), drawPanelBorder(), PanelControls(), patch(), PanelPathEditor(), setPanelLocked(), borderNames (+40 more)

### Community 24 - "buildPrompt.ts"
Cohesion: 0.06
Nodes (71): Point, geometrySignature(), buildPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage() (+63 more)

### Community 25 - "promptHistory.test.ts"
Cohesion: 0.16
Nodes (13): yazl, config, CheckpointRepository, copyAssets(), dirs, setup(), readProjectArchive(), dirs (+5 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "main/index.ts"
Cohesion: 0.14
Nodes (25): electron, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, createWindow(), ownsInstance (+17 more)

### Community 29 - "styleRepository.ts"
Cohesion: 0.19
Nodes (13): installBuiltInReferences(), loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root(), stagedExamples (+5 more)

### Community 30 - "bridge.ts"
Cohesion: 0.21
Nodes (11): coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots(), hasManifest(), scanProjects(), bridge (+3 more)

### Community 32 - "main/index.ts"
Cohesion: 0.14
Nodes (10): zod, registerExportIpc(), registerLoopExportIpc(), fake, options, createLoopExportJob(), populated(), LoopExportOptions (+2 more)

### Community 33 - "WizardWorkspace.tsx"
Cohesion: 0.12
Nodes (24): ReferenceEditor(), Thumb(), useAsset(), FrameVisualFields(), ScriptEditor(), story(), updateFrameScript(), updateStory() (+16 more)

### Community 34 - "variantId"
Cohesion: 0.50
Nodes (4): variantId, maxLength, pattern, type

### Community 36 - "StyleLibrary.tsx"
Cohesion: 0.20
Nodes (12): buildStyleTestPrompt(), ScriptProperties(), ArtisticProfileFields(), StyleLibrary(), refresh(), StylePreview(), createStyleCopy(), freezeStyle() (+4 more)

### Community 38 - "properties"
Cohesion: 0.12
Nodes (17): maxLength, pattern, type, maxItems, minItems, type, properties, frameId (+9 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `model.ts`, `type`, `properties`, `properties`?**
  _High betweenness centrality (0.237) - this node is a cross-community bridge._
- **Should `model.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06086956521739131 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `projectStore.ts`, `ref_node_path`, `model.ts`, `buildScene.ts`, `suggestLayouts.ts`, `uid`, `changeProject`, `projectSchema.ts`, `buildPrompt.ts`, `promptHistory.test.ts`, `main/index.ts`, `bridge.ts`, `WizardWorkspace.tsx`, `StyleLibrary.tsx`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05206611570247934 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `suggestLayouts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05964912280701754 - nodes in this community are weakly interconnected._
- **Should `Actions` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._