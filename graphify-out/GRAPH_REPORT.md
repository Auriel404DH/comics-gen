# Graph Report - comics-gen  (2026-12-28)

## Corpus Check
- 171 files · ~85,228 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 851 nodes · 2668 edges · 26 communities (24 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `15e6f2d0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ref_node_fs
- changeProject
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
1. `Project` - 71 edges
2. `createProject()` - 54 edges
3. `changeProject()` - 53 edges
4. `makeFrame()` - 40 edges
5. `vitest` - 39 edges
6. `showError()` - 38 edges
7. `makePage()` - 38 edges
8. `DesktopBridge` - 34 edges
9. `flushProject()` - 29 edges
10. `App()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `patch()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/lettering/LetteringProperties.tsx → src/features/projects/projectStore.ts
- `PromptReviewTools()` --indirect_call--> `showError()`  [INFERRED]
  src/features/prompts/PromptReviewTools.tsx → src/features/projects/projectStore.ts
- `ScriptProperties()` --indirect_call--> `showError()`  [INFERRED]
  src/features/script/ScriptProperties.tsx → src/features/projects/projectStore.ts
- `refresh()` --indirect_call--> `showError()`  [INFERRED]
  src/features/styles/StyleLibrary.tsx → src/features/projects/projectStore.ts
- `independentArchiveCopy()` --calls--> `uid()`  [EXTRACTED]
  src/features/projects/archiveCopy.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (26 total, 2 thin omitted)

### Community 0 - "ref_node_fs"
Cohesion: 0.05
Nodes (62): electron, @playwright/test, sharp, yazl, zod, independentArchiveCopy(), config, registerAssetIpc() (+54 more)

### Community 1 - "changeProject"
Cohesion: 0.06
Nodes (71): konva, react, SceneDescription, ScenePanel, bindContentDragging(), drawScene(), previews, resolveImages() (+63 more)

### Community 3 - "createProject"
Cohesion: 0.09
Nodes (47): vitest, fixture(), fixture(), fixture(), fixture(), fixture(), fixture(), fixture() (+39 more)

### Community 4 - "Project"
Cohesion: 0.05
Nodes (14): createAutosave(), StylePreview(), createStyleCopy(), freezeStyle(), selectStyle(), StyleTextDefaults(), bridge, DesktopBridge (+6 more)

### Community 5 - "suggestLayouts.ts"
Cohesion: 0.09
Nodes (42): LayoutSuggestions(), save(), Miniature(), hostLayout(), layeredCandidate(), layeredDescription(), layeredLayouts(), Mode (+34 more)

### Community 6 - "panelLayout.ts"
Cohesion: 0.09
Nodes (52): buildScene(), EditorProperties(), PanelControls(), patch(), ExportJob, coverFit(), addVariant(), setActiveVariant() (+44 more)

### Community 7 - "projectSchema.ts"
Cohesion: 0.08
Nodes (32): ProjectTrash(), purgeTrash(), frame(), restoreEntity(), ArtisticProfileFields(), ruleLabels, ArtisticProfile, artisticProfileSchema (+24 more)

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
Cohesion: 0.08
Nodes (50): buildPrompt(), buildStyleTestPrompt(), generationReferences(), selectReferences(), buildScenarioPrompt(), buildArtDirectionPrompt(), buildContextPackage(), buildVisualPreparationPrompt() (+42 more)

### Community 25 - "frames"
Cohesion: 0.50
Nodes (4): maxItems, minItems, type, frames

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `type`, `properties`, `properties`, `scenarioId`?**
  _High betweenness centrality (0.294) - this node is a cross-community bridge._
- **Should `ref_node_fs` be split into smaller, more focused modules?**
  _Cohesion score 0.05019685039370079 - nodes in this community are weakly interconnected._
- **Why does `style` connect `properties` to `properties`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **Should `changeProject` be split into smaller, more focused modules?**
  _Cohesion score 0.058333333333333334 - nodes in this community are weakly interconnected._
- **Why does `properties` connect `properties` to `properties`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Should `createProject` be split into smaller, more focused modules?**
  _Cohesion score 0.0936431989063568 - nodes in this community are weakly interconnected._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.05075187969924812 - nodes in this community are weakly interconnected._