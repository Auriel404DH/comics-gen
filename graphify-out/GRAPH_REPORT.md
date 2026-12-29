# Graph Report - comics-gen  (2026-12-30)

## Corpus Check
- 95 files · ~86,233 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .ico 1)

## Summary
- 530 nodes · 1637 edges · 23 communities (22 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d6e34b59`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- styleRepository.ts
- package.json
- model.ts
- ResourceEditor
- forge.config.ts
- vite
- resourceIpc.ts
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
- autosave.ts
- dependencies
- DesktopBridge
- main/index.ts

## God Nodes (most connected - your core abstractions)
1. `DesktopBridge` - 45 edges
2. `Project` - 26 edges
3. `showError()` - 24 edges
4. `ResourceFile` - 23 edges
5. `VisualWorkspace()` - 23 edges
6. `activeVersion()` - 22 edges
7. `electron` - 20 edges
8. `changeProject()` - 18 edges
9. `uid()` - 18 edges
10. `zod` - 18 edges

## Surprising Connections (you probably didn't know these)
- `ResourceLibrary()` --indirect_call--> `showError()`  [INFERRED]
  src/features/library/ResourceLibrary.tsx → src/features/projects/projectStore.ts
- `StyleEvolution()` --indirect_call--> `showError()`  [INFERRED]
  src/features/library/StyleEvolution.tsx → src/features/projects/projectStore.ts
- `ResourceEditor()` --calls--> `CharacterVariants()`  [EXTRACTED]
  src/features/library/ResourceEditor.tsx → src/features/library/CharacterVariants.tsx
- `ResourceEditor()` --calls--> `StyleEvolution()`  [EXTRACTED]
  src/features/library/ResourceEditor.tsx → src/features/library/StyleEvolution.tsx
- `ResourceEditor()` --calls--> `flushProject()`  [EXTRACTED]
  src/features/library/ResourceEditor.tsx → src/features/projects/projectStore.ts

## Import Cycles
- None detected.

## Communities (23 total, 1 thin omitted)

### Community 0 - "styleRepository.ts"
Cohesion: 0.09
Nodes (42): zod, readCatalog(), readJson(), removeCatalog(), writeCatalog(), atomicWrite(), activeRoot, installBuiltInReferences() (+34 more)

### Community 1 - "package.json"
Cohesion: 0.17
Nodes (11): allowScripts, electron-winstaller@5.4.4, author, description, @types/react-dom@19.3.0, license, main, name (+3 more)

### Community 2 - "model.ts"
Cohesion: 0.07
Nodes (87): react, useAsset(), CharacterVariants(), ComicReader(), PageImage(), addImage(), appendPage(), attachReferences() (+79 more)

### Community 3 - "ResourceEditor"
Cohesion: 0.21
Nodes (13): defaultReferenceNote, Note, ReferenceNotes(), editorText(), ResourceEditor(), markDirty(), readDraft(), removeImage() (+5 more)

### Community 4 - "forge.config.ts"
Cohesion: 0.22
Nodes (7): config, @electron-forge/maker-squirrel@8.1.2, @electron-forge/maker-zip@8.1.2, @electron-forge/plugin-vite@8.1.2, @electron-forge/maker-squirrel, @electron-forge/maker-zip, @electron-forge/plugin-vite

### Community 6 - "vite"
Cohesion: 0.22
Nodes (4): @playwright/test@1.66.1, vite@8.4.5, @playwright/test, vite

### Community 7 - "resourceIpc.ts"
Cohesion: 0.10
Nodes (51): StyleEvolution(), characterRoot(), entrySchema, getCharacterEntry(), listCharacterEntries(), removeCharacterDefinition(), saveCharacterDefinition(), selectLibraryCharacter() (+43 more)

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

### Community 26 - "DesktopBridge"
Cohesion: 0.05
Nodes (14): ProjectRepository, bridge, DesktopBridge, ProjectCard, ScriptOwner, Window, migrateProject(), Asset (+6 more)

### Community 28 - "main/index.ts"
Cohesion: 0.08
Nodes (47): electron, sharp, vitest, registerAssetIpc(), resolveAsset(), storeImage(), decodeImage(), fake (+39 more)

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DesktopBridge` connect `DesktopBridge` to `resourceIpc.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `showError()` (e.g. with `ResourceLibrary()` and `StyleEvolution()`) actually correct?**
  _`showError()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `styleRepository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08672699849170437 - nodes in this community are weakly interconnected._
- **Why does `electron` connect `main/index.ts` to `styleRepository.ts`, `package.json`, `forge.config.ts`, `resourceIpc.ts`, `devDependencies`, `DesktopBridge`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `model.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0676704742125303 - nodes in this community are weakly interconnected._
- **Why does `react` connect `model.ts` to `package.json`, `resourceIpc.ts`, `dependencies`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `resourceIpc.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09711538461538462 - nodes in this community are weakly interconnected._