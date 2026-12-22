# Comics Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Создать личный редактор комиксов Windows с ручным обменом сценариями и изображениями с ChatGPT, локальными проектами и PNG-экспортом.

**Architecture:** Electron main управляет файлами, окнами и диалогами; изолированный renderer содержит React-интерфейс и редактор Konva. Чистая TypeScript-модель хранит сценарий, варианты, референсы и оформление; общий построитель сцены используется экраном и экспортом. JSON-манифест с относительными ссылками и папка ресурсов образуют проект; ZIP — переносимый архив.

**Tech Stack:** TypeScript, Electron, React, Vite, Electron Forge (Vite plugin, Squirrel.Windows), Konva/react-konva, Zod для runtime-проверок, JSON Schema для обмена, Vitest, React Testing Library, Playwright Electron; yauzl/yazl для потоковых ZIP. Версии фиксируются в package-lock.json при реализации, устанавливаются совместимые стабильные релизы, без тега latest в воспроизводимых командах сборки.

**Spec:** [Согласованное ТЗ](../specs/2026-12-22-comics-editor-design.md).


## Статус исполнения — 22 декабря 2026

Задачи 1–13 реализованы и проверены. Из задачи 14 готовы запуск из VS Code, отдельное окно Windows, сборка exe, документация и автоматические проверки. Установка в чистый профиль и ярлыки отложены по последнему указанию пользователя: достаточно `npm start`. Нативный декодер sharp добавлен после реального теста WebP/EXIF. Проверки отдельных обёрток из плана объединены в общие IPC-модули и сквозные сценарии; соответствие и принятые решения записаны в [отчёте](../../implementation-report.md).

Текущая проверка: 56 модульных тестов, 6 production-сквозных тестов и отдельный dev-тест первого показа, typecheck и build успешны. Автоматический тест восьми крупных кадров и 4K прошёл. Мелкие отложенные пункты перечислены в отчёте. Репозиторий остаётся на ветке comics-editor без публикации и слияния в другие ветки.
## Global Constraints

- «Интерфейс русский. Идеи, сценарии, промпты, реплики и подписи комикса — английские».
- «Один чат соответствует одному комиксу»; перенос вручную, без входа в аккаунт и скрытых сетевых запросов.
- «На каждой от 1 до 8 кадров». Страница 9:16; PNG 1080 × 1920 либо 2160 × 3840.
- Стиль фиксируется при первом успешном импорте; изменения библиотеки не меняют копию в комиксе.
- Вариант кадра владеет собственными текстами, оформлением и обрезкой. Никакой библиотеки персонажей или создания поз.
- «Автосохранение после изменений и перед закрытием»; задержка не более двух секунд при штатной работе.
- PNG/JPEG/WebP на входе; страницы и кадры с текстом и без него на выходе.
- Ctrl+Z/Ctrl+Y, видео, модели и API не входят в первую версию.
- До реализации в папке есть только документация; git-репозиторий отсутствует. Этот документ не создаёт код и зависимости.

## Review Focus

1. Кириллица, пробелы, длинные имена и запуск из установленного приложения: данные и картинки открываются по относительным ссылкам (задачи 3, 14).
2. Поздняя запись автосохранения после более новой правки: последнее состояние не заменяется старым (задача 3).
3. Перенос/удаление кадра одновременно с правками его вариантов: объединение по ID сохраняет картинки, а удаление восстанавливается из корзины (задачи 11, 12).
4. Большие картинки, EXIF-поворот и недоступные шрифты: кадр ориентирован верно, экспорт ждёт шрифты и не становится пустым (задачи 8, 10, 13).
5. Неоднозначный сценарий из чата, дубли ID и устаревшая база обмена: понятная ошибка или явный конфликт, без частичной записи (задачи 2, 11).

## Порядок и контрольные результаты

Один связанный продукт, один план: обмен, модель и редактор используют общие ID и структуру. Задачи выполняются последовательно. После 5 — рабочие проекты и импорт; после 10 — редактируемая страница; после 13 — полный цикл до PNG; после 14 — устанавливаемая программа.

Не устанавливать зависимости и не писать продуктовый код до выбора способа исполнения этого плана. Каждый пункт ниже при исполнении заканчивается проверяемым результатом. Обычные подписи и статические панели проверяются вручную; тесты пишутся для поведения, потери данных и интеграций.

## Файловая структура

```text
src/shared/             модель, схемы, команды, IPC-контракт
src/main/               Electron, файлы, архивы, доступ к ресурсам
src/preload/            узкий типизированный bridge
src/features/projects/  создание/открытие, сохранение, архив, корзина
src/features/styles/    библиотека и фиксация копии
src/features/script/    сценарий, обмен и разрешение конфликтов
src/features/prompts/   сборка запросов и выбор референсов
src/features/pages/     шаблоны, порядок и геометрия
src/features/frames/    изображения, варианты и обрезка
src/features/lettering/ текст и авторазмещение
src/features/editor/    сцена, взаимодействие и три панели
src/features/export/    очередь PNG и предэкспортная проверка
src/renderer/           сборка приложения, маршруты, CSS
resources/              встроенные стили, шрифты и лицензии
tests/fixtures/         маленькие валидные и ошибочные проекты/картинки
tests/e2e/              сквозные сценарии в Electron
docs/formats/           форматы, JSON Schema, инструкции для ChatGPT
```

Рядом с модулем — его `*.test.ts(x)`. Компоненты не вызывают filesystem напрямую. В shared нет Electron/React. Не создавать альтернативную модель для экспорта или второй редактор.

## Общий контракт данных

Определить в задаче 2 и использовать далее без переименований:

```ts
type Id = string;
type Rect = { x: number; y: number; width: number; height: number };
type Asset = { id: Id; path: string; mime: string; width: number; height: number;
  previewPath?: string; thumbnailPath?: string };
type TextStyle = { fontId: Id; fontSize: number; color: string;
  align: 'left'|'center'|'right'; outlineColor: string; outlineWidth: number;
  background: string; borderColor: string; borderWidth: number };
type Lettering = { id: Id; sourceTextId?: Id; kind: 'dialogue'|'caption'|'sfx';
  text: string; rect: Rect; tail?: {x: number; y: number}; style: TextStyle };
type Variant = { id: Id; assetId: Id;
  crop: {scale: number; offsetX: number; offsetY: number}; lettering: Lettering[] };
type Character = { id: Id; name: string; description: string; assetIds: Id[] };
type Location = { id: Id; name: string; description: string; assetIds: Id[] };
type Frame = { id: Id; action: string; composition: string;
  characterIds: Id[]; locationIds: Id[]; texts: ScriptText[];
  variants: Variant[]; activeVariantId?: Id; prompt: PromptDraft; referenceIds: Id[] };
type ScriptText = { id: Id; kind: 'dialogue'|'caption'|'sfx'; text: string; speakerId?: Id };
type PromptDraft = { text: string; sourceRevision: number; manuallyEdited: boolean };
type Page = { id: Id; templateId: string; frameIds: Id[];
  background: string; margin: number; gutter: number };
type Style = { id: Id; name: string; description: string; exampleAssetIds: Id[];
  letteringDefaults: Record<ScriptText['kind'], TextStyle> };
type Story = { title: string; idea: string; plot: string; setting: string; details: string;
  requestedFrameRange?: {min: number; max: number};
  characters: Character[]; locations: Location[]; assetIds: Id[] };
type Project = { schemaVersion: 1; id: Id; revision: number; story: Story;
  style: Style; styleLocked: boolean; pages: Page[]; frames: Record<Id, Frame>;
  assets: Record<Id, Asset>; trash: TrashItem[]; exchange: ExchangeState };
```

Rect и tail нормализованы относительно кадра, поля и промежутки — в единицах логической страницы 1080 × 1920. Crop задаёт преобразование относительно исходного cover-fit. `Project` не содержит абсолютных путей или самих пикселей. `TrashItem`, `ExchangeState`, `ScriptDocument` и дискриминированные ошибки конкретизируются в задачах 2/11/12; их файлы и поведение заданы ниже.

## Task 1: Запускаемая оболочка и окружение

**Files:** Create `package.json`, `package-lock.json`, `tsconfig.json`, `forge.config.ts`, `vite.main.config.ts`, `vite.preload.config.ts`, `vite.renderer.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `src/main/index.ts`, `src/preload/index.ts`, `src/shared/bridge.ts`, `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/App.tsx`, `src/renderer/app.css`, `tests/e2e/shell.spec.ts`, `README.md`.

**Interfaces:** Produces `window.comics: DesktopBridge`; первоначально `getAppInfo(): Promise<{version:string}>`, затем только перечисленные методы. `App` — три панели и переключатели «Сценарий», «Редактор», «Стили».

- [x] Проверить Windows/архитектуру и свободное место доступными средствами; CIM сейчас недоступен. Целевая сборка Windows 11 x64, минимальная тестовая конфигурация 8 ГБ RAM; это начальная цель, не измеренная гарантия. Записать реальную конфигурацию в README при приёмке.
- [x] Инициализировать git, если его всё ещё нет; создать минимальную Forge/Vite-конфигурацию, npm scripts `start`, `build`, `typecheck`, `test`, `test:e2e`, `make`. Зафиксировать точные версии и lockfile. `npm ci` должен воспроизводить установку.
- [x] Написать shell-тест: окно имеет заголовок «Редактор комиксов», видны три панели; `window.require` отсутствует, а `window.comics.getAppInfo()` возвращает version. Проверить, что тест падает до реализации окна/bridge.
- [x] Реализовать окно с `contextIsolation:true`, `nodeIntegration:false`, `sandbox:true`; закрытый IPC, запрет внешней навигации. Не открывать ChatGPT внутри привилегированного окна. Squirrel startup обрабатывать отдельно.
- [x] Выполнить `npm run typecheck`, `npm run test:e2e -- tests/e2e/shell.spec.ts`; ожидается успех. Запустить `npm start` и проверить русские подписи.
- [x] Коммит `chore: initialize Windows desktop editor` с явным списком файлов задачи.

## Task 2: Модель, схема и первый импорт сценария

**Files:** Create `src/shared/model.ts`, `src/shared/projectSchema.ts`, `src/shared/scriptSchema.ts`, `src/features/script/parseScript.ts`, `src/features/script/createFromScript.ts`, `src/features/script/parseScript.test.ts`, `tests/fixtures/story.comic.json`, `tests/fixtures/invalid-scripts.json`, `docs/formats/comic.schema.json`, `docs/formats/scenario-example.comic.json`.

**Interfaces:** `parseScript(text:string): {ok:true; document:ScriptDocument}|{ok:false; issues:ValidationIssue[]}`; `createFromScript(draft:Project, script:ScriptDocument): Project`. `ScriptDocument` = `{schemaVersion:1, comicId:Id, baseExchangeRevision:number|null, style:Style, story:Story, pages:ScriptPage[], variantTextOverrides:VariantTextOverride[]}`; `ScriptPage` содержит `id`, `templateId?`, `frames` без картинок; override = `{frameId,variantId,textId,text}`. `ExchangeState` хранит `revision`, `lastAccepted:ScriptDocument|null`, `lastExported:ScriptDocument|null`. `TrashItem` — объединение page/frame/variant с ID, временем, исходным родителем/позицией и полной копией удалённого содержимого.

- [x] Написать тесты: `parseScript(valid).ok === true`; девять кадров, повторный ID, неизвестный персонаж, версия 2 и синтаксическая ошибка возвращают `ok:false` с путём поля. Идентификаторы — непустые ASCII-строки из букв, цифр, `_` и `-`; уникальность проверяется во всём документе. Невалидный импорт не меняет draft.
- [x] Запустить `npm test -- src/features/script/parseScript.test.ts`; получить ожидаемый FAIL для отсутствующих функций.
- [x] Реализовать модель и проверку Zod плюс сверяемую JSON Schema. `createFromScript` копирует стиль/его ресурсы из draft, проверяет совпадение импортированного стиля, выставляет `styleLocked:true`, создаёт кадры без вариантов и сохраняет базу обмена. Ресурсы скрипта могут ссылаться только на известные draft asset IDs; JSON не задаёт пути на диск. Несовпадение стиля — ошибка, не замена.
- [x] Повторить тесты и typecheck; ожидается PASS. Проверить, что экспортированный пример валиден по обеим схемам.
- [x] Коммит `feat: define project and script contracts`.

## Task 3: Локальные проекты и надёжное автосохранение

**Files:** Create `src/main/projects/projectRepository.ts`, `src/main/projects/atomicWrite.ts`, `src/main/projects/projectIpc.ts`, `src/main/assets/assetProtocol.ts`, `src/features/projects/projectStore.ts`, `src/features/projects/autosave.ts`, `src/features/projects/ProjectHome.tsx`, `src/main/projects/projectRepository.test.ts`, `src/features/projects/autosave.test.ts`; Modify bridge/preload/App.

**Interfaces:** `ProjectRepository.create(root:string, project:Project):Promise<void>`, `load(root:string):Promise<Project>`, `save(root:string, project:Project):Promise<void>`; UI `openProject():Promise<Project>`, `createProject():Promise<Project>`, `saveProject(project:Project):Promise<void>`, `assetUrl(assetId:Id):string`. Диалог main выбирает корень; renderer не передаёт произвольный путь на запись. `projectStore.dispatch(command:ProjectCommand):void`, `getProject():Project`; `ProjectCommand` — типизированное объединение действий, расширяемое последующими задачами.

- [x] Тесты: запись/чтение в папке `Комиксы с пробелами`; при ошибке замены файла предыдущий manifest остаётся читаемым; запрос save(revision=3) после save(revision=4) не возвращает состояние к 3; fake timers подтверждают запись за 2000 мс и flush перед закрытием.
- [x] Запустить `npm test -- src/main/projects/projectRepository.test.ts src/features/projects/autosave.test.ts`; ожидается FAIL.
- [x] Реализовать manifest.json, предыдущую исправную копию и временный файл на том же диске. Записи сериализуются по проекту и revision, assets публикуются до ссылающегося manifest. При ошибке UI остаётся «Не сохранено», закрытие предлагает повторить/отказаться от несохранённых правок. При втором открытии той же папки фокусировать существующее окно, не создавать второго писателя.
- [x] Добавить ресурсный протокол с разрешением только ID зарегистрированных файлов активного проекта. Home создаёт/открывает рабочую папку; recent-проекты — в Electron userData.
- [x] Повторить тесты и typecheck; вручную закрыть и открыть изменённый проект, проверить состояние сохранения.
- [x] Коммит `feat: persist local projects with ordered autosave`.

## Task 4: Библиотека стилей и фиксация копии

**Files:** Create `src/features/styles/styleService.ts`, `src/features/styles/StyleLibrary.tsx`, `src/features/styles/StyleEditor.tsx`, `src/features/styles/styleService.test.ts`, `src/main/styles/styleRepository.ts`, `resources/styles/presets.json`, `resources/styles/examples/*.svg`, `resources/fonts/OFL.txt`, `resources/fonts/font-manifest.json`; Modify store/bridge.

**Interfaces:** `selectStyle(project:Project, style:Style):Project`, `freezeStyle(project:Project):Project`; `listStyles():Promise<Style[]>`, `saveStyle(style:Style):Promise<void>`, `attachStyleExamples(styleId:Id):Promise<Style>`. Библиотека имеет собственный каталог assets; выбор копирует примеры в проект с новыми ID.

- [x] Тесты: до импорта стиль меняется; после фиксации `selectStyle` выдаёт `STYLE_LOCKED`; изменение библиотечного объекта не меняет snapshot проекта; сохраняются три примера.
- [x] Запустить `npm test -- src/features/styles/styleService.test.ts`; получить FAIL.
- [x] Реализовать CRUD стилей, оформление по умолчанию для трёх видов текста. Поставить три пресета: ink comic, flat-color cartoon, watercolor; собственные схематические SVG-примеры обозначить как иллюстрации пресетов. Получить распространяемый шрифт с английскими буквами, включить файл шрифта и его лицензию, зарегистрировать fontId; при невозможности загрузки не подменять отсутствие шрифта фиктивным файлом.
- [x] Повторить тесты. Вручную создать стиль, прикрепить картинки и выбрать его для проекта.
- [x] Коммит `feat: add style library and immutable story snapshots`.

## Task 5: Экран сценария, импорт и редактирование контекста

**Files:** Create `src/features/script/ScriptEditor.tsx`, `src/features/script/ImportScriptDialog.tsx`, `src/features/script/storyCommands.ts`, `src/features/script/storyCommands.test.ts`, `src/main/script/scriptFiles.ts`; Modify App/store/bridge.

**Interfaces:** `updateStory(project:Project, patch:Partial<Story>):Project`, `updateFrameScript(project:Project, frameId:Id, patch:Partial<Pick<Frame,'action'|'composition'|'texts'|'characterIds'|'locationIds'>>):Project`; `readScriptFile():Promise<string|null>`, `exportCharacterDescription(characterId:Id):Promise<void>`.

- [x] Тесты: правка персонажа сохраняет ID и отмечает зависимые промпты устаревшими; смена поля story не меняет текст существующего варианта; экспорт персонажа содержит описание в UTF-8. Импорт неверного сценария не фиксирует стиль.
- [x] Запустить `npm test -- src/features/script/storyCommands.test.ts`; ожидается FAIL.
- [x] Реализовать формы истории, необязательный диапазон кадров с `1 <= min <= max`, списки персонажей/локаций и привязки ID. Подключить первый импорт из задачи 2 с просмотром структуры и подтверждением. Фото прикрепляются через общий импорт ресурсов задачи 8; до неё кнопка не имитирует успешную операцию.
- [x] Повторить тесты/typecheck; вручную импортировать fixture и изменить сюжет/реплики. Проверить lock стиля.
- [x] Коммит `feat: edit story context and import initial scripts`.

## Task 6: Промпты, референсы и пакет заданий

**Files:** Create `src/features/prompts/buildPrompt.ts`, `src/features/prompts/selectReferences.ts`, `src/features/prompts/PromptPanel.tsx`, `src/features/prompts/buildPrompt.test.ts`, `src/main/prompts/exportPromptBundle.ts`, `docs/formats/chatgpt-instructions.md`; Modify bridge/store/styles editor.

**Interfaces:** `buildPrompt(project:Project, frameId:Id, mode:'initial'|'refine'|'fresh', notes:string, referenceIds:Id[]):string`; `selectReferences(project:Project, frameId:Id):Id[]`; `exportPromptBundle({frameIds:Id[],mode,notes}):Promise<void>`; `copyText(text:string):Promise<void>`; `buildScenarioPrompt(project:Project):string`, `buildStyleTestPrompt(style:Style):string`.

- [x] Тесты: запрос включает стиль, setting/action/character description и запрет lettering; refine включает активную картинку; fresh исключает её, но сохраняет другие выбранные кадры. Предложенные референсы совпадают по персонажу/локации и не содержат собственную картинку для initial. Ручной prompt не перезаписывается при правке контекста.
- [x] Запустить `npm test -- src/features/prompts/buildPrompt.test.ts`; ожидается FAIL.
- [x] Реализовать текстовые шаблоны, рейтинг референсов (совпадающий персонаж, затем локация, затем общий стиль; порядок истории для равных), устранение повторов; пользователь окончательно выбирает набор. Панель показывает полный текст, имена файлов и режим. Пересборка ручного prompt показывает старую и новую версии и ждёт выбора.
- [x] Сохранение пакета создаёт prompt.txt, refs/ и manifest назначения файлов. «Вся история» готовит последовательные пронумерованные задания, а не вызывает модель. Добавить запрос создания JSON-сценария со схемой, стабильными ID и диапазоном, запрос тестовой сцены стиля.
- [x] Повторить тесты; вручную скопировать запрос и сохранить пакет, проверить порядок и наличие файлов.
- [x] Коммит `feat: prepare ChatGPT prompts and reference bundles`.

## Task 7: Шаблоны и управление страницами

**Files:** Create `src/features/pages/templates.ts`, `src/features/pages/pageCommands.ts`, `src/features/pages/geometry.ts`, `src/features/pages/PageTree.tsx`, `src/features/pages/PageProperties.tsx`, `src/features/pages/pageCommands.test.ts`, `src/features/pages/geometry.test.ts`; Modify App/store.

**Interfaces:** `layoutPage(page:Page):Map<Id,Rect>` в координатах 1080×1920; `moveFrame(project:Project, frameId:Id, targetPageId:Id, index:number):Project`; `addPage(project:Project,index:number):Project`; `addFrame(project:Project,pageId:Id,index:number):Project`; `reorderPages(project:Project,pageIds:Id[]):Project`; `applyTemplate(project:Project,pageId:Id,templateId:string):Project`. При нехватке/избытке кадров шаблон выбирается явно.

- [x] Тесты: для каждого n=1..8 ровно n непересекающихся рамок внутри полей; перенос кадра сохраняет variants; девятый кадр отклоняется без мутации; перестановка страниц меняет порядок, не ID. Нулевую страницу разрешить как черновик с приглашением добавить кадр, но не как валидную страницу импортированного сценария.
- [x] Запустить оба файла тестов; получить FAIL.
- [x] Создать минимум по одному читаемому шаблону на n, дополнительные «широкий верхний» для 3/5 и «крупный первый» для 4/6. Реализовать дерево, добавление/перестановку, выбор шаблона, фон/поля/gutter. Не позволять полям схлопнуть рамки. Удаление подключить в задаче 12.
- [x] Повторить тесты; вручную проверить 1 и 8 кадров и перенос между страницами.
- [x] Коммит `feat: add page templates and frame ordering`.

## Task 8: Импорт картинок, варианты и cover-fit

**Files:** Create `src/main/assets/importAsset.ts`, `src/features/frames/variantCommands.ts`, `src/features/frames/coverFit.ts`, `src/features/frames/VariantStrip.tsx`, `src/features/frames/ImageDropTarget.tsx`, `src/features/frames/variantCommands.test.ts`, `src/features/frames/coverFit.test.ts`, `src/main/assets/importAsset.test.ts`; Modify bridge/store/ScriptEditor/StyleEditor.

**Interfaces:** `importImage(sourceToken:string):Promise<Asset>`; `sourceToken` получается от диалога или preload drop, не произвольный renderer-путь. `addVariant(project:Project,frameId:Id,asset:Asset):Project`; `setActiveVariant(project:Project,frameId:Id,variantId:Id):Project`; `coverFit(image:{width:number;height:number},frame:Rect,crop:Variant['crop']):Rect`. `attachReference(project,owner:{kind:'story'|'character'|'location',id:Id},assetId:Id):Project`.

- [x] Тесты: второй импорт создаёт второй вариант; изменение первого не меняет второй; прямоугольное изображение заполняет вертикальную рамку; экстремальный сдвиг ограничивается без пустых полос. Повреждённая картинка и файл с неверным расширением не создают вариант. EXIF-поворот даёт ожидаемые ориентированные размеры.
- [x] Запустить три файла тестов; ожидается FAIL.
- [x] Реализовать декодирование по содержимому, копирование оригинала в assets, создание ориентированного preview и ограниченной миниатюры; оригинал неизменен. Ограничения импорта: файл до 100 MiB, декодированные размеры до 40 MP, предупреждение вместо зависания при превышении. Хранить preview как производный ресурс; ссылки переносимы.
- [x] Подключить drop, picker, ленту вариантов и привязки референсов. Новому варианту пока назначать пустой lettering; задача 10 добавит его инициализацию. Экспорт оригинала — точное копирование исходного файла.
- [x] Повторить тесты; проверить JPEG/WebP/PNG, фото-поворот и переключение вариантов вручную.
- [x] Коммит `feat: import images and preserve independent frame variants`.

## Task 9: Общая сцена и взаимодействие с изображением

**Files:** Create `src/features/editor/buildScene.ts`, `src/features/editor/SceneCanvas.tsx`, `src/features/editor/EditorWorkspace.tsx`, `src/features/editor/selectionStore.ts`, `src/features/editor/buildScene.test.ts`, `tests/e2e/crop.spec.ts`; Modify App.

**Interfaces:** `buildScene(project:Project,pageId:Id,options:{includeText:boolean}):SceneDescription`; `SceneDescription` содержит фон, рамки, asset IDs, clip-rect и трансформации, позже — lettering. `SceneCanvas` потребляет эту структуру; handles/selection не входят в описание экспортируемой сцены.

- [x] Тест: buildScene использует только activeVariant, clip совпадает с layoutPage; изменение выделения не меняет описание сцены. E2E: drag/zoom картинки меняет crop, переключение страницы и возврат восстанавливают его.
- [x] Запустить unit и e2e; подтвердить FAIL для отсутствующей сцены.
- [x] Реализовать Konva Stage в логических 1080×1920, viewport zoom только для экрана, ограниченный pan/zoom кадра через coverFit. Все изменения — команды store; сцена не является хранилищем проекта.
- [x] Повторить проверки и вручную проверить страницу при разных размерах окна.
- [x] Коммит `feat: render editable comic pages on a shared scene`.

## Task 10: Текст, облачка, хвостики и авторазмещение

**Files:** Create `src/features/lettering/layoutLettering.ts`, `src/features/lettering/letteringCommands.ts`, `src/features/lettering/LetteringProperties.tsx`, `src/features/lettering/LetteringNode.tsx`, `src/features/lettering/fonts.ts`, `src/features/lettering/layoutLettering.test.ts`, `tests/e2e/lettering.spec.ts`; Modify buildScene/SceneCanvas/addVariant.

**Interfaces:** `layoutLettering(texts:ScriptText[],style:Style,frame:Rect):Lettering[]`; `updateLettering(project:Project,frameId:Id,variantId:Id,elementId:Id,patch:Partial<Lettering>):Project`; `findTextOverflow(scene:SceneDescription):Id[]`; `loadFonts(fontIds:Id[]):Promise<{missing:Id[]}>`.

- [x] Тесты: dialogue получает tail, caption фон/рамку, sfx не рисует контейнер; sourceTextId сохраняется; пустой текст не создаёт артефакт; длинная реплика отмечается overflow. Два варианта имеют разные независимые rect/text; отсутствующий fontId даёт fallback и предупреждение.
- [x] Запустить `npm test -- src/features/lettering/layoutLettering.test.ts`; получить FAIL.
- [x] Реализовать простую раскладку по порядку чтения внутри верхней/нижней полосы рамки, с ограничением высоты и явным overflow. Добавить text editor, drag/resize, настройки всех TextStyle-полей, перемещаемый tail; handles не экспортируются. Размер шрифта измеряется в логических единицах страницы и масштабируется вместе со сценой.
- [x] Подключить layoutLettering при каждом addVariant. Изменения текста в варианте не меняют canonical frame.texts; отдельная команда «Перенести текст в сценарий» обновляет sourceTextId-связанный текст. Авторазмещение повторяется только по явной команде или для новой картинки.
- [x] Выполнить unit и `npm run test:e2e -- tests/e2e/lettering.spec.ts`; проверить, что после редактирования и смены варианта восстанавливаются разные тексты, хвостики и размеры.
- [x] Коммит `feat: add editable dialogue captions and sound effects`.

## Task 11: Безопасный повторный импорт и актуальный экспорт сценария

**Files:** Create `src/features/script/mergeScript.ts`, `src/features/script/exportScript.ts`, `src/features/script/ImportChangesDialog.tsx`, `src/features/script/mergeScript.test.ts`, `src/features/script/exportScript.test.ts`; Modify ImportScriptDialog/bridge/scriptFiles.

**Interfaces:** `previewImport(project:Project,incoming:ScriptDocument):ImportPreview`; preview содержит additions/updates/deletions/conflicts и baseRevision; `applyImport(project:Project,preview:ImportPreview,choices:ImportChoices):Project`; `exportScript(project:Project):ScriptDocument`. Конфликт имеет entityId, field, base/local/incoming, optional variantId, defaultChoice:'local'.

- [x] Тесты: переименование не создаёт новый кадр; перенос по ID сохраняет варианты; incoming-поправка поверх ручной реплики создаёт конфликт с default local; отмена сохраняет исходный deep equality. Удалённый кадр с ручным вариантом переносится в trash только после выбора. Несовпадающие comicId/style блокируются, stale base вызывает отчёт и не применяется автоматически.
- [x] Запустить оба файла тестов; ожидается FAIL.
- [x] Реализовать трёхстороннее сравнение с lastExported/lastAccepted. Неизвестная база требует повторного экспорта текущего сценария, не эвристического слияния. Если project.revision изменился после preview, пересчитать просмотр. Вложения и геометрия не приходят из сценария и не затираются им. Вариантные тексты разрешаются отдельно; подписи, созданные вручную без sourceTextId, сохраняются.
- [x] При первом импорте lastAccepted сохраняется; при экспорте lastExported и exchange revision сохраняются атомарно. Export включает canonical тексты и все variantTextOverrides; ChatGPT-инструкция требует сохранять ID и базу. Новые строки для существующего варианта получают начальную раскладку, старые rect/tail не сбрасываются. Удаление строки — явный пункт просмотра.
- [x] Повторить тесты; вручную выполнить export → правка текста в чате/fixture → import → local/incoming выбор. Проверить восстановление картинок и оформления.
- [x] Коммит `feat: reconcile script updates without losing manual edits`.

## Task 12: Корзина и переносимый архив проекта

**Files:** Create `src/features/projects/trashCommands.ts`, `src/features/projects/TrashPanel.tsx`, `src/main/projects/projectArchive.ts`, `src/features/projects/trashCommands.test.ts`, `src/main/projects/projectArchive.test.ts`; Modify bridge/home/page/variant controls.

**Interfaces:** `trashEntity(project:Project,kind:'page'|'frame'|'variant',id:Id):Project`; `restoreEntity(project:Project,trashId:Id,target?:{pageId:Id;index:number}):Project`; `purgeTrash(project:Project,trashIds:Id[]):Project`; `writeProjectArchive(root:string,destination:string):Promise<void>`; `readProjectArchive(source:string,destination:string):Promise<Project>`.

- [x] Тесты: удаление/восстановление страницы возвращает кадры и варианты; восстановление девятого кадра требует другой позиции; удаление активного варианта выбирает оставшийся, либо оставляет пустой кадр. Архив открывается после удаления исходной папки, включая корзину/шрифты/стиль. Записи `../escape`, абсолютные/UNC/drive-пути, symlink и дубли нормализованных имён отклоняются без публикации проекта.
- [x] Запустить два файла тестов; ожидается FAIL.
- [x] Реализовать архив во временной папке, проверить манифест, ресурсы, ссылки и PNG/JPEG/WebP, после проверки публиковать рабочую папку. Лимиты извлечения: до 10 000 файлов, до 10 GiB распакованных данных; остановка до превышения, понятная ошибка. Экспорт ждать flush; неизменённый исходный archive сохранять. При совпадении comicId предложить открыть существующий либо сделать копию с новым ID и сброшенной базой обмена.
- [x] Подключить корзину к удалениям UI и импорту. Purge требует подтверждения; сборка неиспользуемых assets сохраняет ссылки из trash/стиля/референсов. Библиотека целиком не архивируется.
- [x] Повторить тесты; вручную открыть архив в новой папке с кириллицей.
- [x] Коммит `feat: restore deleted content and transfer complete projects`.

## Task 13: PNG страниц, кадров и массовый экспорт

**Files:** Create `src/features/export/renderPng.ts`, `src/features/export/exportPlan.ts`, `src/features/export/ExportDialog.tsx`, `src/main/export/writeExport.ts`, `src/features/export/exportPlan.test.ts`, `tests/e2e/png-export.spec.ts`; Modify bridge/editor.

**Interfaces:** `planExport(project:Project,options:{scope:'all'|'page'|'frame';id?:Id;height:1920|3840;text:'both'|'with'|'without'}):ExportJob[]`; `renderPng(scene:SceneDescription,region:Rect,height:1920|3840):Promise<Uint8Array>`; `writeExport(jobs:ExportJob[],overwrite:'skip'|'replace'|'cancel'):Promise<ExportReport>`. Сначала UI выбирает папку/политику, затем main принимает только относительные пути из проверенного export plan.

- [x] Тесты: 1920 даёт 1080×1920, 3840 даёт 2160×3840; imена и порядок отвечают spec, пустые кадры/overflow входят в предупреждения. E2E сравнивает crop кадра и соответствующую область страницы пиксельно на fixture без антиалиасинга границ; вариант without не содержит контейнеров, хвостов и текста. Ручки выделения отсутствуют, исходный файл экспортируется байт-в-байт.
- [x] Запустить unit/e2e; получить FAIL для отсутствующего экспорта.
- [x] Реализовать невидимую экспортную сцену через buildScene с той же геометрией. Дождаться декодирования всех картинок и `loadFonts`, экспортировать последовательно, освобождать canvas/bitmap между файлами. Без viewport zoom/devicePixelRatio; логические 1080×1920 умножаются на 1/2. Границы кадра округлять один раз и одинаково при crop и scene.
- [x] Добавить предэкспортный отчёт и разрешение неполного комикса; массовый экспорт обеих версий в четыре согласованные папки. Прогресс и отмена между файлами, частичный результат перечисляется; существующие файлы не затираются до выбора replace.
- [x] Повторить тесты; вручную экспортировать 8 кадров с большими изображениями в 4K и проверить, что файлы не пустые. Отсутствующий шрифт предупреждается до экспорта.
- [x] Коммит `feat: export comic pages and panels as PNG`.

## Task 14: Установщик, полный проход и документация

**Files:** Modify `forge.config.ts`, `package.json`, `src/main/index.ts`, `README.md`; Create `tests/e2e/comic-workflow.spec.ts`, `docs/user-guide.md`, `docs/release-checklist.md`, `resources/app.ico`, `resources/THIRD_PARTY_NOTICES.md`.

**Interfaces:** `npm run make` создаёт установщик Windows x64; рабочие данные живут в userData/выбранной папке, не внутри каталога установки. Ярлык открывает приложение без терминала. Автообновления и сертификат подписи не обязательны для личной сборки; отсутствие подписи указать в release checklist.

- [ ] Добавить сквозной тест: новый стиль → сценарий → 2 страницы/3 кадра → 2 варианта → свои тексты → export scenario → конфликтный import → корзина/restore → archive reopen → PNG обеих версий. Assertion: ID, активный вариант и тексты сохраняются, размеры PNG точны.
- [ ] Запустить `npm run test:e2e -- tests/e2e/comic-workflow.spec.ts`; получить FAIL только если ещё отсутствует интеграция, не вводить искусственно ломающие проверки.
- [ ] Довести интеграцию и Squirrel installer/ярлыки, отключить dev-only зависимости от localhost в production. Включить лицензии, шрифты, встроенные примеры и JSON Schema в пакет; проверить custom asset protocol в упакованном renderer.
- [ ] Выполнить `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run make`. Все обязательные проверки успешны; build artifacts указаны в release checklist.
- [ ] Установить сборку в тестовой пользовательской среде, запустить ярлык без dev server, создать проект в `Комиксы для Shorts`, импортировать архив и экспортировать 4K. Проверить перенос рабочей папки, повторное открытие, отсутствие внешних запросов в обычном редактировании. Если политика среды блокирует установку — явно записать непроверенный пункт, не выдавать его за пройденный.
- [ ] Записать фактические ОС/RAM, скорость открытия тестового проекта и время 4K-экспорта; при превышении разумного ожидания добавить прогресс, не обещать неподтверждённую производительность. Описать ручной обмен с одним чатом на комикс, отличие чистых PNG и оригиналов, резервное копирование и отсутствие Ctrl+Z.
- [ ] Коммит `release: package and verify the Windows comic editor`.

## Сопоставление с ТЗ

| Раздел/критерий ТЗ | Задачи |
| --- | --- |
| 1–3: цель, Windows, границы | 1, 6, 14 |
| 4: стиль → комикс → кадр | 2, 4, 5, 6 |
| 5–6: основной путь и интерфейс | 1, 5–10, 14 |
| 7: страницы и шаблоны | 7, 9 |
| 8: промпты и референсы | 5, 6, 8 |
| 9: независимые варианты | 8–10 |
| 10: текст и оформление | 4, 10 |
| 11: JSON, конфликты, актуальный экспорт | 2, 5, 11 |
| 12: автосохранение, корзина, архив | 3, 12 |
| 13: PNG | 13 |
| 14: архитектура/данные | 1–3, 9, 14 |
| Приёмка 1–3 | 1–5, 14 |
| Приёмка 4–5 | 6 |
| Приёмка 6–8 | 7–10 |
| Приёмка 9–10 | 11 |
| Приёмка 11–13 | 3, 12 |
| Приёмка 14–15 | 13, 14 |

## Самопроверка плана

Проверены все разделы ТЗ и 15 критериев приёмки. Один контракт ID и модели используется импортом, вариантами, сценой и архивом. Пять рисков Review Focus привязаны к тестам соответствующих задач. Решения по стеку, лимитам импорта, геометрии, начальному набору пресетов и целевой тестовой платформе приняты разработчиком в рамках делегированных технических решений; они не расширяют продукт до генератора/видеоредактора.

## Основания выбора библиотек

- Electron: изоляция renderer и узкий preload bridge по [Context Isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation).
- Общая сцена и PNG с коэффициентом разрешения: [Konva Canvas Export](https://konvajs.org/docs/posts/canvas-export-image.html).
- Windows installer: [Electron Forge Squirrel.Windows](https://forge.electronjs.org/config/makers/squirrel.windows/).

## Передача в реализацию

План подготовлен; продуктовый код ещё не создавался. Рекомендуется последовательное исполнение основным агентом с проверкой готового приложения: задачи связаны общей моделью и выиграют от непрерывного контекста. Альтернатива — отдельный исполнитель и проверяющий на каждую задачу. Способ выбирает пользователь после просмотра плана.
