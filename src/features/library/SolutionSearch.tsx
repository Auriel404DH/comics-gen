import {
  solutionStatuses,
  solutionTypes,
  type SolutionFilter,
} from "../../shared/solutionSelection";

export function SolutionSearch({
  value,
  onChange,
}: {
  value: SolutionFilter;
  onChange: (value: SolutionFilter) => void;
}) {
  return (
    <div className="row">
      <label>
        Поиск приёмов
        <input
          type="search"
          value={value.query}
          onChange={(event) =>
            onChange({ ...value, query: event.target.value })
          }
          placeholder="Название, задача, тег или источник"
        />
      </label>
      <label>
        Тип приёма
        <select
          value={value.type}
          onChange={(event) => onChange({ ...value, type: event.target.value })}
        >
          <option value="">Все типы</option>
          {Object.entries(solutionTypes).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Статус карточки
        <select
          value={value.status}
          onChange={(event) =>
            onChange({ ...value, status: event.target.value })
          }
        >
          <option value="">Все статусы</option>
          {Object.entries(solutionStatuses).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
