import type { Project } from "../../shared/model";
import { ScriptEditor } from "../script/ScriptEditor";
export function WizardScenario({ project }: { project: Project }) {
  return (
    <div className="wizard-form">
      <p className="wizard-lead">
        Подготовьте задание для ChatGPT, затем импортируйте ответ .comic.json.
        Отправка выполняется вручную в чате этой истории.
      </p>
      {project.pages.length ? (
        <>
          <p>
            {project.pages.length} стр. ·{" "}
            {project.pages.reduce((sum, page) => sum + page.frameIds.length, 0)}{" "}
            кадров · {project.story.characters.length} персонажей
          </p>
          <div className="wizard-storyboard">
            {project.pages.map((page, pi) => (
              <section key={page.id}>
                <h2>Страница {pi + 1}</h2>
                {page.frameIds.map((id, index) => (
                  <article key={id}>
                    <span className="wizard-number">{index + 1}</span>
                    <div>
                      <h3>
                        {project.frames[id].action || "Действие ещё не описано"}
                      </h3>
                      <p className="muted">{project.frames[id].composition}</p>
                    </div>
                  </article>
                ))}
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="wizard-note">
          <h2>Сценарий ещё не добавлен</h2>
          <p>
            Запрос учтёт вашу идею и выбранный стиль. После импорта здесь
            появится последовательность кадров.
          </p>
        </div>
      )}
      <details className="wizard-extra">
        <summary>Редактировать историю, персонажей и реплики</summary>
        <ScriptEditor project={project} />
      </details>
    </div>
  );
}
