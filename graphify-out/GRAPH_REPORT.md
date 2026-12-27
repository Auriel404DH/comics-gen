# Graph Report - comics-gen  (2026-12-27)

## Corpus Check
- 136 files · ~69,439 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 720 nodes · 2152 edges · 28 communities (26 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `83032d4f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ref_node_fs
- changeProject
- model.ts
- createProject
- Project
- suggestLayouts.ts
- panelLayout.ts
- projectSchema.ts
- caption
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
- frameId
- frames
- panelLayout.ts
- @testing-library/react@16.3.3

## God Nodes (most connected - your core abstractions)
1. `Project` - 58 edges
2. `changeProject()` - 50 edges
3. `createProject()` - 44 edges
4. `showError()` - 35 edges
5. `DesktopBridge` - 34 edges
6. `vitest` - 32 edges
7. `makeFrame()` - 31 edges
8. `App()` - 29 edges
9. `makePage()` - 29 edges
10. `flushProject()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `crop()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/editor/EditorProperties.tsx → src/features/projects/projectStore.ts
- `SceneCanvas()` --indirect_call--> `showError()`  [INFERRED]
  src/features/editor/SceneCanvas.tsx → src/features/projects/projectStore.ts
- `patch()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/lettering/LetteringProperties.tsx → src/features/projects/projectStore.ts
- `opened()` --calls--> `setProject()`  [EXTRACTED]
  src/features/script/ImportScriptDialog.tsx → src/features/projects/projectStore.ts
- `refresh()` --indirect_call--> `showError()`  [INFERRED]
  src/features/styles/StyleLibrary.tsx → src/features/projects/projectStore.ts

## Import Cycles
- None detected.

## Communities (28 total, 2 thin omitted)

### Community 0 - "ref_node_fs"
Cohesion: 0.06
Nodes (51): electron, @playwright/test, yazl, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), registerExportIpc() (+43 more)

### Community 1 - "changeProject"
Cohesion: 0.09
Nodes (53): react, ReferenceEditor(), Thumb(), useAsset(), labels, ProjectHome(), changeStatus(), refresh() (+45 more)

### Community 2 - "model.ts"
Cohesion: 0.10
Nodes (20): transferTextToScript(), LetteringProperties(), patch(), createAutosave(), updateFrameScript(), updateStory(), Character, ExchangeState (+12 more)

### Community 3 - "createProject"
Cohesion: 0.10
Nodes (45): vitest, fixture(), fixture(), fixture(), fixture(), purgeTrash(), restoreEntity(), trashEntity() (+37 more)

### Community 4 - "Project"
Cohesion: 0.06
Nodes (7): freezeStyle(), selectStyle(), bridge, DesktopBridge, Asset, Project, Style

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.09
Nodes (42): LayoutSuggestions(), save(), Miniature(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode (+34 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.11
Nodes (31): konva, buildScene(), SceneDescription, ScenePanel, bindContentDragging(), drawScene(), previews, resolveImages() (+23 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.11
Nodes (21): zod@4.6.7, zod, asset, frameSchema, id, layoutPresetSchema, lettering, number (+13 more)

### Community 8 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 9 - "properties"
Cohesion: 0.11
Nodes (17): additionalProperties, anyOf, maxLength, pattern, type, minItems, type, properties (+9 more)

### Community 10 - "type"
Cohesion: 0.18
Nodes (18): items, items, type, items, items, additionalProperties, maxLength, pattern (+10 more)

### Community 11 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, electron@45.8.2, @playwright/test@1.66.1, prettier@3.10.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react@19.3.4, @types/react-dom@19.3.0 (+10 more)

### Community 12 - "properties"
Cohesion: 0.12
Nodes (17): type, type, type, type, assetIds, details, idea, plot (+9 more)

### Community 13 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, electron-squirrel-startup@1.0.1, @fontsource/comic-neue@5.3.1, konva@10.14.0, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2, sharp@0.35.6 (+8 more)

### Community 14 - "properties"
Cohesion: 0.13
Nodes (15): type, type, maxLength, pattern, type, type, description, exampleAssetIds (+7 more)

### Community 15 - "package.json"
Cohesion: 0.14
Nodes (13): allowScripts, electron-winstaller@5.4.4, author, description, @electron-forge/cli@8.1.2, @types/yauzl@3.4.0, license, main (+5 more)

### Community 16 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+5 more)

### Community 17 - "properties"
Cohesion: 0.15
Nodes (13): properties, templateId, text, textId, variantId, type, type, maxLength (+5 more)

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

### Community 24 - "frameId"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, frameId

### Community 25 - "frames"
Cohesion: 0.50
Nodes (4): maxItems, minItems, type, frames

### Community 26 - "panelLayout.ts"
Cohesion: 0.13
Nodes (34): EditorProperties(), crop(), importImage(), PanelControls(), patch(), addVariant(), setActiveVariant(), layoutLettering() (+26 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.282) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `showError()` (e.g. with `SceneCanvas()` and `ProjectHome()`) actually correct?**
  _`showError()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `ref_node_fs` be split into smaller, more focused modules?**
  _Cohesion score 0.057805469020422294 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `ref_node_fs`, `changeProject`, `model.ts`, `createProject`, `suggestLayouts.ts`, `panelLayout.ts`, `panelLayout.ts`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.09350547730829421 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `model.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._