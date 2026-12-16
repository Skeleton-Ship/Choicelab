import { getStore } from "../../../data/dataStore";
import { ProjectEndingAction } from "../../../typings";
import { requestSettingChange } from "../settingChanges";

/*
 * The General pane's ending setting: what the player does when the story
 * reaches its end. "Do nothing" keeps today's behavior; "Return to start"
 * begins the story again, clearing the project's saved history (see
 * navigation.ts in the player).
 */
export function SettingsEnding() {
  const store = getStore();
  const initial = store.project.settings.ending;
  return (
    <div class="section ending">
      <h2>When project ends:</h2>
      <div class="ui-dropdown">
        <select
          name="project-ending-action"
          value={initial.action}
          onChange={(e) => {
            requestSettingChange(
              "ending.action",
              (e.target as HTMLSelectElement).value as ProjectEndingAction
            );
          }}
        >
          <option value="doNothing">Do nothing</option>
          <option value="returnToStart">Return to start</option>
        </select>
      </div>
    </div>
  );
}
