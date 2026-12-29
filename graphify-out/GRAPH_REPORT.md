# Graph Report - comics-gen  (2026-12-29)

## Corpus Check
- 81 files · ~77,026 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 470 nodes · 1354 edges · 22 communities (21 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `59237d94`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.tsx
- package.json
- autosave.ts
- forge.config.ts
- dependencies
- vite
- styleRepository.ts
- pageWorkflow.ts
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
- DesktopBridge
- main/index.ts

## God Nodes (most connected - your core abstractions)
1. `DesktopBridge` - 36 edges
2. `Project` - 26 edges
3. `VisualWorkspace()` - 24 edges
4. `activeVersion()` - 21 edges
5. `changeProject()` - 18 edges
6. `showError()` - 18 edges
7. `uid()` - 18 edges
8. `flushProject()` - 17 edges
9. `requireRoot()` - 16 edges
10. `electron` - 16 edges

## Surprising Connections (you probably didn't know these)
- `characterWithImage()` --calls--> `newResource()`  [EXTRACTED]
  src/main/catalogs/resourceTransfer.test.ts → src/shared/resourceSchema.ts
- `copyResource()` --calls--> `uid()`  [EXTRACTED]
  src/features/library/ResourceEditor.tsx → src/shared/model.ts
- `ResourceLibrary()` --calls--> `newResource()`  [EXTRACTED]
  src/features/library/ResourceLibrary.tsx → src/shared/resourceSchema.ts
- `migrateProject()` --calls--> `createProject()`  [EXTRACTED]
  src/shared/migrateProject.ts → src/shared/model.ts
- `migrateProject()` --calls--> `emptyVisual()`  [EXTRACTED]
  src/shared/migrateProject.ts → src/shared/model.ts

## Import Cycles
- None detected.

## Communities (22 total, 1 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.11
Nodes (46): react, useAsset(), copyResource(), editorText(), ResourceEditor(), markDirty(), readDraft(), removeImage() (+38 more)

### Community 1 - "package.json"
Cohesion: 0.17
Nodes (11): allowScripts, electron-winstaller@5.4.4, author, description, @types/react-dom@19.3.0, license, main, name (+3 more)

### Community 4 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 5 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, electron-squirrel-startup@1.0.1, react@19.3.1, react-dom@19.3.1, sharp@0.35.6, zod@4.6.7, electron-squirrel-startup, react-dom

### Community 6 - "vite"
Cohesion: 0.22
Nodes (4): @playwright/test@1.66.1, vite@8.4.5, @playwright/test, vite

### Community 7 - "styleRepository.ts"
Cohesion: 0.12
Nodes (44): zod, readCatalog(), readJson(), removeCatalog(), writeCatalog(), characterRoot(), entrySchema, getCharacterEntry() (+36 more)

### Community 8 - "pageWorkflow.ts"
Cohesion: 0.07
Nodes (61): addImage(), appendPage(), attachReferences(), editTask(), generationTask(), importScript(), includedPages(), movePage() (+53 more)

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

### Community 26 - "DesktopBridge"
Cohesion: 0.05
Nodes (19): ProjectRepository, bridge, DesktopBridge, LibraryStyle, ProjectCard, ScriptOwner, Window, migrateProject() (+11 more)

### Community 28 - "main/index.ts"
Cohesion: 0.08
Nodes (46): electron, sharp, vitest, registerAssetIpc(), resolveAsset(), storeImage(), decodeImage(), fake (+38 more)

## Knowledge Gaps
- **1 isolated node(s):** `activeRoot`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 131 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `package.json`, `dependencies`, `pageWorkflow.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `activeRoot` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10588972431077694 - nodes in this community are weakly interconnected._
- **Why does `electron` connect `main/index.ts` to `package.json`, `forge.config.ts`, `styleRepository.ts`, `devDependencies`, `DesktopBridge`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `styleRepository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11901306240928883 - nodes in this community are weakly interconnected._
- **Should `pageWorkflow.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07351351351351351 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._