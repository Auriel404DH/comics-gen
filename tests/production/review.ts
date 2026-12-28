import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Style } from "../../src/shared/model";
import { outputDirectory, sourceDirectory } from "./fixture";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
function image(src: string, label: string) {
  return `<figure><a href="${src}"><img src="${src}" alt="${escape(label)}" loading="lazy"></a><figcaption>${escape(label)}</figcaption></figure>`;
}
export async function writeReview(styles: Style[], verified = false) {
  await mkdir(path.join(outputDirectory, "review-assets"), { recursive: true });
  await copyFile(
    path.join(sourceDirectory, "art/ink-creatures-minimal-v1.png"),
    path.join(outputDirectory, "review-assets/minimal-rejected.png"),
  );
  for (const [source, target] of [
    ["shadow-silhouette-wash-shared-v1.png", "shadow-before.png"],
    ["shadow-silhouette-wash-shared.png", "shadow-after.png"],
  ])
    await copyFile(
      path.join(sourceDirectory, "art", source),
      path.join(outputDirectory, "review-assets", target),
    );
  const comparison = styles
    .map((s) =>
      image(
        !verified && s.id === "shadow-silhouette-wash"
          ? "review-assets/shadow-after.png"
          : `exports/${s.id}/frames/without-text/page-01-frame-01.png`,
        `${s.name} — исходный референс ещё не предоставлен`,
      ),
    )
    .join("");
  const body = `<h1>Production test — Tea at Closing Time</h1>
<p><strong>${verified ? "Полный технический прогон завершён." : "Полный Electron-прогон текущей версии набора не подтверждён. Показаны сохранённые экспорты предыдущих запусков; обновлённый силуэтный арт v2 показан непосредственно из исходного PNG и ждёт повторного импорта/экспорта."}</strong></p>
<p>Пять проектов, восемь листов. Это тестовые оригинальные арты по текстовым профилям, а не замена референсов. Технический прогон не является автоматической художественной приёмкой.</p>
<h2>Одна сцена в пяти стилях</h2><div class="gallery">${comparison}</div>
<h2>Последовательность и ракурсы</h2><div class="gallery">${image("exports/ink-creatures/pages/without-text/page-02.png", "Смена стороны наблюдения. Чистый профиль достигнут лишь частично; этот вариант отмечен needs-refinement.")}</div>
<h2>Силуэтный профиль: уточнение художественного запроса</h2><div class="gallery">${image("review-assets/shadow-before.png", "Первая попытка: слишком подробная одежда")}${image("review-assets/shadow-after.png", "Уточнение: чёрные силуэты вместо прорисованной одежды")}</div>
<h2>Кадр-деталь: первая попытка и уточнение роли референса</h2><div class="gallery">${image("review-assets/minimal-rejected.png", "Отклонено: вместо детали модель сохранила обеих героинь")}${image("exports/ink-creatures/frames/without-text/page-03-frame-01.png", "Повтор: одна рука, чайник и кружка, минимум окружения")}</div>
<h2>Локальная доработка</h2><div class="gallery">${image("exports/ink-creatures/frames/without-text/page-01-frame-01.png", "До: однотонная синяя кружка")}${image("exports/ink-creatures/frames/without-text/page-04-frame-01.png", "После: добавлена полоса; обе версии сохранены в проекте")}</div>
<h2>Изменение композиции после импорта</h2><div class="gallery">${image("exports/ink-creatures/unadjusted-layout/frames/without-text/page-03-frame-01.png", "После уменьшения высоты: основание чайника обрезано")}${image("exports/ink-creatures/after-layout-change/frames/without-text/page-03-frame-01.png", "После ручного смещения Y: основание чайника возвращено в кадр")}</div>
<h2>Отдельный текстовый слой</h2><div class="gallery">${image("exports/ink-creatures/pages/with-text/page-01.png", "С подписью под сравнительным кадром")}${image("exports/ink-creatures/pages/without-text/page-01.png", "Без подписи, исходный арт сохранён")}</div>
<h2>Замечания для художественного просмотра</h2><ul><li>В тушевом фоне есть мягкая тональная неоднородность, хотя профиль запрещает градиенты.</li><li>Для силуэтного профиля потребовалось явно ограничить детализацию одежды; обе попытки сохранены.</li><li>Копирование кадра как continuity-референса может удерживать старый ракурс; нужно явно ограничивать его назначение.</li><li>После смены геометрии важные предметы требуют ручной проверки кадрирования.</li><li>Соответствие оригиналам всех пяти стилей не проверено: референсы ожидаются.</li></ul>
<h2>Переносимые проекты</h2><ul>${styles.map((s) => `<li><a href="projects/${s.id}/">${escape(s.name)}</a> — открыть эту папку в Comic Studio.</li>`).join("")}</ul>`;
  await writeFile(
    path.join(outputDirectory, "review.html"),
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Comic Studio — production test</title><style>body{font:16px/1.5 system-ui;max-width:1400px;margin:32px auto;padding:0 20px;color:#222}h2{margin-top:42px}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}figure{margin:0}img{width:100%;max-height:700px;object-fit:contain;background:#eee}figcaption{padding:8px 0}a{color:#245b96}</style>${body}</html>`,
    "utf8",
  );
}
