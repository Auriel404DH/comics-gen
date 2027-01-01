import type { Visual } from "../../shared/model";

export function PromptResourceContext({
  prompt,
}: {
  prompt: Visual["prompts"][number];
}) {
  return (
    <details>
      <summary>Сохранённый контекст ресурсов</summary>
      {prompt.resourceContext ? (
        <>
          <p>
            Снимок проекта при подготовке запроса. Обновления и удаление
            карточек библиотеки его не меняют. Точный отправляемый текст и
            список изображений записаны в самом запросе.
          </p>
          <pre className="mono">
            {JSON.stringify(prompt.resourceContext, null, 2)}
          </pre>
        </>
      ) : (
        <p>
          Этот запрос создан до сохранения снимков ресурсов. Его исходный текст
          и референсы сохранены; недостающие версии карточек восстановить точно
          нельзя.
        </p>
      )}
    </details>
  );
}
