# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 202 files · ~97,426 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 964 nodes · 3224 edges · 34 communities (31 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bb25f179`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- main/index.ts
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
- scenarioId
- vite
- PromptPanel.tsx
- bridge.ts
- Project
- caption
- projectArchive.ts
- scriptIpc.ts
- frameId
- id
- panelBorder.ts
- @types/react@19.3.4

## God Nodes (most connected - your core abstractions)
1. `Project` - 82 edges
2. `changeProject()` - 60 edges
3. `createProject()` - 58 edges
4. `makeFrame()` - 46 edges
5. `makePage()` - 44 edges
6. `showError()` - 43 edges
7. `vitest` - 41 edges
8. `DesktopBridge` - 34 edges
9. `panelAppearance()` - 33 edges
10. `flushProject()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `update()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/frames/VariantGenerationInfo.tsx → src/features/projects/projectStore.ts
- `patch()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/lettering/LetteringProperties.tsx → src/features/projects/projectStore.ts
- `persistDraft()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/prompts/PromptPanel.tsx → src/features/projects/projectStore.ts
- `SceneCanvas()` --indirect_call--> `showError()`  [INFERRED]
  src/features/editor/SceneCanvas.tsx → src/features/projects/projectStore.ts
- `PromptReviewTools()` --indirect_call--> `showError()`  [INFERRED]
  src/features/prompts/PromptReviewTools.tsx → src/features/projects/projectStore.ts

## Import Cycles
- None detected.

## Communities (34 total, 3 thin omitted)

### Community 0 - "main/index.ts"
Cohesion: 0.12
Nodes (24): sharp@0.35.6, electron, sharp, independentArchiveCopy(), registerAssetIpc(), resolveAsset(), decodeImage(), fake (+16 more)

### Community 1 - "changeProject"
Cohesion: 0.09
Nodes (55): react, ReferenceEditor(), Thumb(), geometrySignature(), labels, ProjectHome(), changeStatus(), refresh() (+47 more)

### Community 3 - "createProject"
Cohesion: 0.08
Nodes (50): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), createAutosave(), fixture() (+42 more)

### Community 4 - "buildScene.ts"
Cohesion: 0.10
Nodes (33): konva, buildScene(), SceneDescription, ScenePanel, bindContentDragging(), drawLettering(), drawPanelElements(), drawScene() (+25 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.07
Nodes (60): brokenLayout(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode, Pair, popupPosition() (+52 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.06
Nodes (78): EditorProperties(), crop(), importImage(), LayoutSuggestions(), save(), Miniature(), LayoutWarnings(), messages (+70 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.06
Nodes (44): zod, ruleLabels, loadBuiltInStyles(), Entry, entrySchema, load(), registerStyleIpc(), root() (+36 more)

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
Nodes (18): devDependencies, electron@45.8.2, @electron-forge/cli@8.1.2, @playwright/test@1.66.1, prettier@3.10.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react-dom@19.3.0 (+10 more)

### Community 12 - "properties"
Cohesion: 0.12
Nodes (17): type, type, type, type, assetIds, details, idea, plot (+9 more)

### Community 13 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, electron-squirrel-startup@1.0.1, @fontsource/comic-neue@5.3.1, konva@10.14.0, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2, yauzl@3.4.0 (+7 more)

### Community 14 - "properties"
Cohesion: 0.13
Nodes (15): type, type, type, additionalProperties, required, type, description, exampleAssetIds (+7 more)

### Community 15 - "package.json"
Cohesion: 0.14
Nodes (13): allowScripts, electron-winstaller@5.4.4, author, description, @testing-library/react@16.3.3, typescript@7.1.2, license, main (+5 more)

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
Cohesion: 0.08
Nodes (51): useAsset(), buildPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt() (+43 more)

### Community 25 - "bridge.ts"
Cohesion: 0.16
Nodes (15): LayoutPresetRepository, registerLibraryIpc(), requireKnown(), coverAsset(), listProjectCards(), projectCard(), readCover(), knownRoots() (+7 more)

### Community 26 - "Project"
Cohesion: 0.09
Nodes (3): bridge, DesktopBridge, Project

### Community 27 - "caption"
Cohesion: 0.10
Nodes (20): additionalProperties, properties, required, type, additionalProperties, properties, required, type (+12 more)

### Community 28 - "projectArchive.ts"
Cohesion: 0.16
Nodes (13): yazl, atomicWrite(), CheckpointRepository, copyAssets(), dirs, setup(), readProjectArchive(), dirs (+5 more)

### Community 29 - "scriptIpc.ts"
Cohesion: 0.19
Nodes (15): createFromScript(), parseScript(), valid(), validateScriptResources(), ValidationIssue, scenarioId(), usesScript(), scriptAssetIds() (+7 more)

### Community 30 - "frameId"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, frameId

### Community 31 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

### Community 32 - "panelBorder.ts"
Cohesion: 0.33
Nodes (7): BorderControls(), drawPanelBorder(), borderNames, borderPoints(), borderPreset(), effectiveBorder(), PanelBorder

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.266) - this node is a cross-community bridge._
- **Should `main/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12280701754385964 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.08648648648648649 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `caption`, `id`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.07826384142173616 - nodes in this community are weakly interconnected._
- **Should `buildScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._