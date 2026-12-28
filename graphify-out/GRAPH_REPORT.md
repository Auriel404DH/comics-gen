# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 166 files · ~82,036 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 836 nodes · 2594 edges · 27 communities (25 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1342c9e9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ref_node_fs
- changeProject
- trashCommands.ts
- createProject
- Project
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
- frames
- @types/react-dom@19.3.0

## God Nodes (most connected - your core abstractions)
1. `Project` - 69 edges
2. `changeProject()` - 53 edges
3. `createProject()` - 52 edges
4. `showError()` - 38 edges
5. `vitest` - 38 edges
6. `makeFrame()` - 37 edges
7. `makePage()` - 35 edges
8. `DesktopBridge` - 34 edges
9. `flushProject()` - 29 edges
10. `App()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `persistDraft()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/prompts/PromptPanel.tsx → src/features/projects/projectStore.ts
- `opened()` --calls--> `setProject()`  [EXTRACTED]
  src/features/script/ImportScriptDialog.tsx → src/features/projects/projectStore.ts
- `SceneCanvas()` --indirect_call--> `showError()`  [INFERRED]
  src/features/editor/SceneCanvas.tsx → src/features/projects/projectStore.ts
- `PromptReviewTools()` --indirect_call--> `showError()`  [INFERRED]
  src/features/prompts/PromptReviewTools.tsx → src/features/projects/projectStore.ts
- `refresh()` --indirect_call--> `showError()`  [INFERRED]
  src/features/styles/StyleLibrary.tsx → src/features/projects/projectStore.ts

## Import Cycles
- None detected.

## Communities (27 total, 2 thin omitted)

### Community 0 - "ref_node_fs"
Cohesion: 0.05
Nodes (54): electron, @playwright/test, sharp, yazl, independentArchiveCopy(), config, registerAssetIpc(), resolveAsset() (+46 more)

### Community 1 - "changeProject"
Cohesion: 0.07
Nodes (69): react, EditorProperties(), crop(), importImage(), LayoutSuggestions(), save(), ExportDialog(), run() (+61 more)

### Community 2 - "trashCommands.ts"
Cohesion: 0.35
Nodes (9): ProjectTrash(), purgeTrash(), frame(), restoreEntity(), TrashItem, projectSchema, framePromptAssets(), recordAssets() (+1 more)

### Community 3 - "createProject"
Cohesion: 0.07
Nodes (57): vitest, fixture(), fixture(), fixture(), createAutosave(), fixture(), fixture(), fixture() (+49 more)

### Community 4 - "Project"
Cohesion: 0.08
Nodes (3): DesktopBridge, Asset, Project

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.09
Nodes (40): Miniature(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode, Pair, popupPosition() (+32 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.08
Nodes (49): konva, buildScene(), SceneDescription, ScenePanel, bindContentDragging(), drawScene(), previews, resolveImages() (+41 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.07
Nodes (35): zod, ruleLabels, loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root() (+27 more)

### Community 8 - "properties"
Cohesion: 0.04
Nodes (46): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+38 more)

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
Cohesion: 0.11
Nodes (19): type, type, maxLength, pattern, type, type, additionalProperties, required (+11 more)

### Community 15 - "package.json"
Cohesion: 0.14
Nodes (13): allowScripts, electron-winstaller@5.4.4, author, description, @types/react@19.3.4, @types/yazl@3.3.1, license, main (+5 more)

### Community 16 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+5 more)

### Community 17 - "properties"
Cohesion: 0.12
Nodes (17): maxLength, pattern, type, properties, frameId, templateId, text, textId (+9 more)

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
Cohesion: 0.10
Nodes (44): buildPrompt(), buildScenarioPrompt(), generationReferences(), selectReferences(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt(), formatPanelPrompt() (+36 more)

### Community 25 - "frames"
Cohesion: 0.50
Nodes (4): maxItems, minItems, type, frames

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.299) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `showError()` (e.g. with `SceneCanvas()` and `ProjectHome()`) actually correct?**
  _`showError()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Should `ref_node_fs` be split into smaller, more focused modules?**
  _Cohesion score 0.05334512231063955 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.06842105263157895 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `properties`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.0729312762973352 - nodes in this community are weakly interconnected._