# Graph Report - comics-gen  (2026-12-31)

## Corpus Check
- 174 files · ~134,011 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 881 nodes · 3168 edges · 37 communities (28 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `049293df`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- migrate-data.py
- package.json
- App.tsx
- pageWorkflow.ts
- forge.config.ts
- Project
- frames
- resourceTransfer.ts
- model.ts
- properties
- properties
- devDependencies
- properties
- comic.schema.json
- id
- Asset
- compilerOptions
- characters
- projectSchema.ts
- locations
- scripts
- contextExport.ts
- dependencies
- ResourceKind
- prettier@3.10.3
- pageLettering.ts
- DesktopBridge
- typescript@7.1.2
- styleRepository.ts
- styleRepository.ts
- resourceSchema.ts
- ComparisonViewport.tsx
- projectResources.ts
- bridge.ts
- styleEvolutionIpc.ts
- ResourceFile
- Idea

## God Nodes (most connected - your core abstractions)
1. `DesktopBridge` - 56 edges
2. `Project` - 50 edges
3. `activeVersion()` - 48 edges
4. `createProject()` - 40 edges
5. `VisualWorkspace()` - 34 edges
6. `vitest` - 34 edges
7. `changeProject()` - 32 edges
8. `ResourceFile` - 31 edges
9. `emptyVisual()` - 31 edges
10. `react` - 31 edges

## Surprising Connections (you probably didn't know these)
- `contextAssetIds()` --indirect_call--> `characterAssetIds()`  [INFERRED]
  src/shared/projectSchema.ts → src/shared/characterVariants.ts
- `change()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/pages/ContinuityPanel.tsx → src/features/projects/projectStore.ts
- `SeriesSettings()` --indirect_call--> `showError()`  [INFERRED]
  src/features/projects/SeriesSettings.tsx → src/features/projects/projectStore.ts
- `fixture()` --indirect_call--> `root()`  [INFERRED]
  src/main/export/contextExport.test.ts → src/main/styles/styleRepository.ts
- `Registry` --calls--> `projectRegistryFile()`  [EXTRACTED]
  src/main/projects/projectRegistry.ts → src/main/dataPaths.ts

## Import Cycles
- None detected.

## Communities (37 total, 9 thin omitted)

### Community 1 - "package.json"
Cohesion: 0.17
Nodes (11): allowScripts, electron-winstaller@5.4.4, author, description, @types/react-dom@19.3.0, license, main, name (+3 more)

### Community 2 - "App.tsx"
Cohesion: 0.06
Nodes (87): react, ContextBrief(), fields, ContextExportControls(), exportContext(), CharacterVariants(), ComparisonFields(), fieldNames (+79 more)

### Community 3 - "pageWorkflow.ts"
Cohesion: 0.06
Nodes (87): useAsset(), ContinuityPanel(), change(), FactEditor(), MemoryEditor(), MemorySummary(), PromptContinuityNotice(), TransitionStatus() (+79 more)

### Community 4 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 6 - "frames"
Cohesion: 0.67
Nodes (3): minItems, type, frames

### Community 7 - "resourceTransfer.ts"
Cohesion: 0.15
Nodes (34): readCatalog(), removeCatalog(), characterRoot(), entrySchema, getCharacterEntry(), listCharacterEntries(), removeCharacterDefinition(), saveCharacterDefinition() (+26 more)

### Community 8 - "model.ts"
Cohesion: 0.06
Nodes (37): @playwright/test, sharp, vite, vitest, importScript(), fixture(), createAutosave(), fake (+29 more)

### Community 9 - "properties"
Cohesion: 0.17
Nodes (12): properties, scenarioId, schemaVersion, story, maxLength, pattern, type, const (+4 more)

### Community 10 - "properties"
Cohesion: 0.24
Nodes (14): items, items, additionalProperties, properties, required, type, items, items (+6 more)

### Community 11 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, electron@45.8.2, @electron-forge/cli@8.1.2, @playwright/test@1.66.1, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react@19.3.4, vite@8.4.5 (+5 more)

### Community 12 - "properties"
Cohesion: 0.12
Nodes (16): default, type, default, type, default, type, details, idea (+8 more)

### Community 13 - "comic.schema.json"
Cohesion: 0.40
Nodes (4): additionalProperties, required, $schema, type

### Community 14 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

### Community 16 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+7 more)

### Community 17 - "characters"
Cohesion: 0.67
Nodes (3): default, type, characters

### Community 18 - "projectSchema.ts"
Cohesion: 0.09
Nodes (28): zod, artisticProfileSchema, contextBriefSchema, continuityCategories, ContinuityFact, continuityFactSchema, ContinuityMemory, continuityMemorySchema (+20 more)

### Community 19 - "locations"
Cohesion: 0.67
Nodes (3): default, type, locations

### Community 20 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, format, make, pretest:e2e, start, test, test:e2e (+1 more)

### Community 21 - "contextExport.ts"
Cohesion: 0.10
Nodes (32): canonical(), digest(), exportProjectContext(), imageBytes(), inside(), previousSnapshot(), snapshot(), ContextImageSource (+24 more)

### Community 22 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, electron-squirrel-startup@1.0.1, react@19.3.1, react-dom@19.3.1, sharp@0.35.6, zod@4.6.7, electron-squirrel-startup, react-dom

### Community 25 - "pageLettering.ts"
Cohesion: 0.16
Nodes (22): PageTextControls(), TextGeometry(), LetteringImage(), TextLayerOverlay(), TextSpeakerFields(), renderPageImage(), balloonShape(), color (+14 more)

### Community 28 - "styleRepository.ts"
Cohesion: 0.08
Nodes (58): electron, registerAssetIpc(), resolveAsset(), storeImage(), fake, decodeImage(), bundledStylesRoot(), configuredDataRoot() (+50 more)

### Community 29 - "styleRepository.ts"
Cohesion: 0.15
Nodes (24): readJson(), writeCatalog(), activeRoot, installBuiltInReferences(), loadBuiltInStyles(), directories, nextStyleEntry(), snapshotSchema (+16 more)

### Community 30 - "resourceSchema.ts"
Cohesion: 0.16
Nodes (23): registerCharacterVariantIpc(), readResourceFile(), writeResourceFile(), addExample(), importResource(), kindSchema, limitedRead(), resolveConflict() (+15 more)

### Community 31 - "ComparisonViewport.tsx"
Cohesion: 0.16
Nodes (17): ComparisonImage, ComparisonSheet(), ComparisonViewport(), ImageRegion(), PromptResourceContext(), modes, RegionFields(), VersionComparison() (+9 more)

### Community 32 - "projectResources.ts"
Cohesion: 0.15
Nodes (24): applyUpdate(), assignResource(), comparable(), compareProjectResource(), currentFile(), digest(), idsFor(), queue (+16 more)

### Community 33 - "bridge.ts"
Cohesion: 0.13
Nodes (8): bridge, ProjectCard, ScriptOwner, Window, ScriptDocument, ComicSeries, SolutionRevision, StyleRevision

### Community 34 - "styleEvolutionIpc.ts"
Cohesion: 0.42
Nodes (9): registerStyleEvolutionIpc(), styleHistory(), getStyleEntry(), requireResourceImages(), activeStyleExamples(), mergeStyleResult(), styleChanges(), styleEvolutionPrompt() (+1 more)

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Project` connect `Project` to `App.tsx`, `pageWorkflow.ts`, `model.ts`, `contextExport.ts`, `pageLettering.ts`, `styleRepository.ts`, `ComparisonViewport.tsx`, `projectResources.ts`, `bridge.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05630630630630631 - nodes in this community are weakly interconnected._
- **Why does `DesktopBridge` connect `DesktopBridge` to `Project`, `Asset`, `ResourceKind`, `projectResources.ts`, `bridge.ts`, `ResourceFile`, `Idea`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `pageWorkflow.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.061455525606469004 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App.tsx` to `package.json`, `pageWorkflow.ts`, `dependencies`, `pageLettering.ts`, `ComparisonViewport.tsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `resourceTransfer.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14864864864864866 - nodes in this community are weakly interconnected._
- **Should `model.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06424050632911392 - nodes in this community are weakly interconnected._