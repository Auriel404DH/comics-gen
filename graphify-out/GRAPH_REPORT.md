# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 184 files · ~90,870 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 899 nodes · 2899 edges · 32 communities (29 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fbb1c3c8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- main/index.ts
- changeProject
- ref_node_fs
- createProject
- checkpointRepository.ts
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
- scenarioId
- vite
- PromptPanel.tsx
- libraryIpc.ts
- @types/react-dom@19.3.0
- caption
- promptHistory.test.ts
- styleRepository.ts
- frameId
- id

## God Nodes (most connected - your core abstractions)
1. `Project` - 74 edges
2. `createProject()` - 56 edges
3. `changeProject()` - 53 edges
4. `makeFrame()` - 43 edges
5. `makePage()` - 41 edges
6. `vitest` - 40 edges
7. `showError()` - 38 edges
8. `DesktopBridge` - 34 edges
9. `flushProject()` - 29 edges
10. `App()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `SceneCanvas()` --indirect_call--> `showError()`  [INFERRED]
  src/features/editor/SceneCanvas.tsx → src/features/projects/projectStore.ts
- `PromptReviewTools()` --indirect_call--> `showError()`  [INFERRED]
  src/features/prompts/PromptReviewTools.tsx → src/features/projects/projectStore.ts
- `refresh()` --indirect_call--> `showError()`  [INFERRED]
  src/features/styles/StyleLibrary.tsx → src/features/projects/projectStore.ts
- `registerLibraryIpc()` --indirect_call--> `listProjectCards()`  [INFERRED]
  src/main/projects/libraryIpc.ts → src/main/projects/projectCards.ts
- `setup()` --calls--> `CheckpointRepository`  [EXTRACTED]
  src/main/projects/checkpointRepository.test.ts → src/main/projects/checkpointRepository.ts

## Import Cycles
- None detected.

## Communities (32 total, 3 thin omitted)

### Community 0 - "main/index.ts"
Cohesion: 0.17
Nodes (17): electron, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake, registerExportIpc(), createWindow() (+9 more)

### Community 1 - "changeProject"
Cohesion: 0.07
Nodes (70): react, EditorProperties(), crop(), importImage(), ExportDialog(), run(), planExport(), ReferenceEditor() (+62 more)

### Community 3 - "createProject"
Cohesion: 0.07
Nodes (60): vitest, fixture(), fixture(), fixture(), fixture(), createAutosave(), fixture(), fixture() (+52 more)

### Community 4 - "checkpointRepository.ts"
Cohesion: 0.18
Nodes (7): atomicWrite(), CheckpointRepository, copyAssets(), LayoutPresetRepository, registerLibraryIpc(), Checkpoint, LayoutPreset

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.07
Nodes (69): LayoutSuggestions(), save(), Miniature(), brokenLayout(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts() (+61 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.07
Nodes (58): konva, buildScene(), SceneDescription, ScenePanel, bindContentDragging(), drawScene(), previews, resolveImages() (+50 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.07
Nodes (37): zod, ProjectTrash(), purgeTrash(), frame(), restoreEntity(), choices, ruleLabels, ArtisticProfile (+29 more)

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
Nodes (18): devDependencies, electron@45.8.2, @electron-forge/cli@8.1.2, @playwright/test@1.66.1, prettier@3.10.3, @testing-library/react@16.3.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12 (+10 more)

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
Cohesion: 0.14
Nodes (13): allowScripts, electron-winstaller@5.4.4, author, description, @types/react@19.3.4, @types/yazl@3.3.1, license, main (+5 more)

### Community 16 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+5 more)

### Community 17 - "properties"
Cohesion: 0.12
Nodes (17): maxItems, minItems, type, properties, frames, templateId, text, textId (+9 more)

### Community 18 - "requestedFrameRange"
Cohesion: 0.15
Nodes (13): exclusiveMinimum, maximum, type, exclusiveMinimum, maximum, type, max, min (+5 more)

### Community 19 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 20 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, make, pretest:e2e, start, test, test:dev, test:e2e (+1 more)

### Community 21 - "create-icon.cjs"
Cohesion: 0.33
Nodes (5): dib, fs, head, mask, pixels

### Community 22 - "scenarioId"
Cohesion: 0.40
Nodes (5): scenarioId, description, maxLength, pattern, type

### Community 24 - "PromptPanel.tsx"
Cohesion: 0.05
Nodes (47): buildPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt(), formatObservation() (+39 more)

### Community 25 - "libraryIpc.ts"
Cohesion: 0.19
Nodes (15): requireKnown(), fake, coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots(), Registry (+7 more)

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "promptHistory.test.ts"
Cohesion: 0.22
Nodes (11): sharp, yazl, config, setup(), readProjectArchive(), dirs, validateArchivePath(), writeProjectArchive() (+3 more)

### Community 29 - "styleRepository.ts"
Cohesion: 0.24
Nodes (11): loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root(), stagedExamples, fake (+3 more)

### Community 30 - "frameId"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, frameId

### Community 31 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.282) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.06539753639417693 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.122) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.06969520481459911 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`, `id`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **Should `suggestLayouts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06511746680286006 - nodes in this community are weakly interconnected._
- **Should `panelLayout.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06757865937072503 - nodes in this community are weakly interconnected._