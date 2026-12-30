# Graph Report - comics-gen  (2026-12-30)

## Corpus Check
- 99 files · ~92,287 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 535 nodes · 1664 edges · 27 communities (23 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0774c08e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- styleRepository.ts
- package.json
- pageWorkflow.ts
- App.tsx
- forge.config.ts
- Project
- vite
- resourceIpc.ts
- bridge.ts
- properties
- properties
- devDependencies
- properties
- comic.schema.json
- id
- scenarioId
- compilerOptions
- characters
- idea
- locations
- scripts
- ResourceFile
- dependencies
- ResourceKind
- Idea
- DesktopBridge
- main/index.ts

## God Nodes (most connected - your core abstractions)
1. `DesktopBridge` - 46 edges
2. `Project` - 26 edges
3. `VisualWorkspace()` - 24 edges
4. `showError()` - 24 edges
5. `ResourceFile` - 23 edges
6. `activeVersion()` - 22 edges
7. `electron` - 20 edges
8. `changeProject()` - 18 edges
9. `flushProject()` - 18 edges
10. `uid()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `ImageView()` --calls--> `useAsset()`  [EXTRACTED]
  src/features/pages/VisualWorkspace.tsx → src/features/frames/useAsset.ts
- `PageCollection()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/pages/VisualWorkspace.tsx → src/features/projects/projectStore.ts
- `PageOrderControls()` --calls--> `changeProject()`  [EXTRACTED]
  src/features/pages/VisualWorkspace.tsx → src/features/projects/projectStore.ts
- `StyleExport()` --calls--> `flushProject()`  [EXTRACTED]
  src/features/pages/VisualWorkspace.tsx → src/features/projects/projectStore.ts
- `PromptOutput()` --calls--> `flushProject()`  [EXTRACTED]
  src/features/pages/VisualWorkspace.tsx → src/features/projects/projectStore.ts

## Import Cycles
- None detected.

## Communities (27 total, 4 thin omitted)

### Community 0 - "styleRepository.ts"
Cohesion: 0.13
Nodes (29): zod, readCatalog(), readJson(), removeCatalog(), writeCatalog(), atomicWrite(), activeRoot, installBuiltInReferences() (+21 more)

### Community 1 - "package.json"
Cohesion: 0.17
Nodes (11): allowScripts, electron-winstaller@5.4.4, author, description, @types/react-dom@19.3.0, license, main, name (+3 more)

### Community 2 - "pageWorkflow.ts"
Cohesion: 0.06
Nodes (66): addImage(), appendPage(), attachReferences(), editTask(), generationTask(), importScript(), includedPages(), initialPromptAssets() (+58 more)

### Community 3 - "App.tsx"
Cohesion: 0.10
Nodes (52): react, useAsset(), CharacterVariants(), defaultReferenceNote, Note, ReferenceNotes(), editorText(), ResourceEditor() (+44 more)

### Community 4 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 5 - "Project"
Cohesion: 0.20
Nodes (3): ProjectRepository, migrateProject(), Project

### Community 6 - "vite"
Cohesion: 0.22
Nodes (4): @playwright/test@1.66.1, vite@8.4.5, @playwright/test, vite

### Community 7 - "resourceIpc.ts"
Cohesion: 0.11
Nodes (50): characterRoot(), entrySchema, getCharacterEntry(), listCharacterEntries(), removeCharacterDefinition(), saveCharacterDefinition(), selectLibraryCharacter(), registerCharacterVariantIpc() (+42 more)

### Community 8 - "bridge.ts"
Cohesion: 0.17
Nodes (6): bridge, ProjectCard, ScriptOwner, Window, Asset, StyleRevision

### Community 9 - "properties"
Cohesion: 0.18
Nodes (11): minItems, type, properties, pages, schemaVersion, story, const, type (+3 more)

### Community 10 - "properties"
Cohesion: 0.28
Nodes (13): items, items, minItems, type, additionalProperties, properties, required, type (+5 more)

### Community 11 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, electron@45.8.2, @electron-forge/cli@8.1.2, prettier@3.10.3, @types/electron-squirrel-startup@1.0.2, @types/node@26.6.12, @types/react@19.3.4, typescript@7.1.2 (+7 more)

### Community 12 - "properties"
Cohesion: 0.15
Nodes (13): default, type, default, type, details, plot, setting, title (+5 more)

### Community 13 - "comic.schema.json"
Cohesion: 0.40
Nodes (4): additionalProperties, required, $schema, type

### Community 14 - "id"
Cohesion: 0.50
Nodes (4): maxLength, pattern, type, id

### Community 15 - "scenarioId"
Cohesion: 0.50
Nodes (4): scenarioId, maxLength, pattern, type

### Community 16 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+7 more)

### Community 17 - "characters"
Cohesion: 0.67
Nodes (3): default, type, characters

### Community 18 - "idea"
Cohesion: 0.67
Nodes (3): default, type, idea

### Community 19 - "locations"
Cohesion: 0.67
Nodes (3): default, type, locations

### Community 20 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, format, make, pretest:e2e, start, test, test:e2e (+1 more)

### Community 22 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, electron-squirrel-startup@1.0.1, react@19.3.1, react-dom@19.3.1, sharp@0.35.6, zod@4.6.7, electron-squirrel-startup, react-dom

### Community 28 - "main/index.ts"
Cohesion: 0.08
Nodes (46): electron, sharp, vitest, registerAssetIpc(), resolveAsset(), storeImage(), fake, decodeImage() (+38 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DesktopBridge` connect `DesktopBridge` to `Project`, `bridge.ts`, `ResourceFile`, `ResourceKind`, `Idea`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `styleRepository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13213213213213212 - nodes in this community are weakly interconnected._
- **Why does `electron` connect `main/index.ts` to `styleRepository.ts`, `package.json`, `forge.config.ts`, `resourceIpc.ts`, `bridge.ts`, `devDependencies`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `pageWorkflow.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06196213425129088 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App.tsx` to `package.json`, `pageWorkflow.ts`, `dependencies`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09603729603729604 - nodes in this community are weakly interconnected._
- **Should `resourceIpc.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10523532522474881 - nodes in this community are weakly interconnected._