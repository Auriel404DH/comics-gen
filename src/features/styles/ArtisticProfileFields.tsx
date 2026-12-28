import type { ArtisticProfile } from "../../shared/artisticProfileSchema";

const ruleLabels = {
  shapeLanguage: "Формы",
  anatomy: "Анатомия",
  face: "Лица",
  eyes: "Глаза",
  hair: "Волосы",
  contours: "Контуры",
  texture: "Фактура",
  color: "Цвет",
  lighting: "Освещение",
  environment: "Окружение",
  composition: "Композиция",
  detailEconomy: "Экономия деталей",
};
export function ArtisticProfileFields({
  profile,
  onChange,
}: {
  profile: ArtisticProfile;
  onChange: (profile: ArtisticProfile) => void;
}) {
  return (
    <details>
      <summary>Художественный профиль · расширенные настройки</summary>
      <label>Версия профиля</label>
      <input
        aria-label="Версия профиля"
        value={profile.version}
        onChange={(e) => onChange({ ...profile, version: e.target.value })}
      />
      <label>Visual Code · English</label>
      <textarea
        aria-label="Visual Code"
        value={profile.visualCode}
        onChange={(e) => onChange({ ...profile, visualCode: e.target.value })}
      />
      <label>Полная спецификация · English</label>
      <textarea
        aria-label="Полная спецификация"
        value={profile.specification}
        onChange={(e) =>
          onChange({ ...profile, specification: e.target.value })
        }
      />
      {(Object.keys(ruleLabels) as Array<keyof typeof ruleLabels>).map(
        (key) => (
          <div key={key}>
            <label>{ruleLabels[key]} · English</label>
            <textarea
              aria-label={`Правило: ${ruleLabels[key]}`}
              value={profile.rules[key]}
              onChange={(e) =>
                onChange({
                  ...profile,
                  rules: { ...profile.rules, [key]: e.target.value },
                })
              }
            />
          </div>
        ),
      )}
      <label>Запрещённые тенденции · English · по одной на строку</label>
      <textarea
        aria-label="Запрещённые тенденции"
        defaultValue={profile.negativeRules.join("\n")}
        onBlur={(e) =>
          onChange({
            ...profile,
            negativeRules: e.target.value
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean),
          })
        }
      />
    </details>
  );
}
