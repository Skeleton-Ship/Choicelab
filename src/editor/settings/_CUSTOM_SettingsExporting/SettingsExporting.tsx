import { useEffect, useRef, useState } from "preact/hooks";
import { getStore } from "../../../data/dataStore";
import { getAssetsFolderName } from "../../../fs/exportProject";
import { requestSettingChange } from "../settingChanges";

/*
 * The Exporting pane: where a project's assets live when the project is
 * exported. "With project files" keeps today's behavior; "For use at another
 * location" points the player at a base URL the author uploads the assets
 * folder to (see exportProject.ts).
 */
export function SettingsExporting() {
  const store = getStore();
  const initial = store.project.settings.exporting;
  const remote = initial.assets === "remote";
  const radioName = "export-assets-location";

  // Local display value while the field is focused, so keystrokes aren't
  // lost or reverted while waiting for the project window's store broadcast
  // (same approach as NumberField)
  const isFocused = useRef(false);
  const [urlValue, setUrlValue] = useState(initial.assetsBaseUrl);
  useEffect(() => {
    if (!isFocused.current) setUrlValue(initial.assetsBaseUrl);
  }, [initial.assetsBaseUrl]);
  // The player strips trailing slashes when building URLs; match that here
  const displayUrl = urlValue.trim().replace(/\/+$/, "");

  return (
    <>
      <div class="section">
        <h2>Export assets:</h2>
        <div class="export-options" role="radiogroup" aria-label="Export assets">
          <label>
            <input
              type="radio"
              name={radioName}
              checked={!remote}
              onChange={() => {
                requestSettingChange("exporting.assets", "withProject");
              }}
            />
            <span>With project files</span>
          </label>
          <label>
            <input
              type="radio"
              name={radioName}
              checked={remote}
              onChange={() => {
                requestSettingChange("exporting.assets", "remote");
              }}
            />
            <span>For use at another location</span>
          </label>
        </div>
        <div class="export-url">
          <label class="url-label" for="export-assets-url">
            URL:
          </label>
          <input
            type="text"
            id="export-assets-url"
            class="ui-text-field"
            placeholder="https://example.com/my-story"
            value={urlValue}
            disabled={!remote}
            onChange={(e) => {
              const value = (e.target as HTMLInputElement).value;
              setUrlValue(value);
              requestSettingChange(
                "exporting.assetsBaseUrl",
                value.trim(),
                { merge: true }
              );
            }}
            onFocus={() => {
              isFocused.current = true;
            }}
            onBlur={() => {
              isFocused.current = false;
              setUrlValue(initial.assetsBaseUrl);
            }}
          />
        </div>
        {remote ? (
          <p class="description">
            After exporting, upload the exported assets folder to this
            location. Your project will load assets from:
            <span class="resolved-url">
              <span class={displayUrl ? "url-segment" : "url-segment empty"}>
                {displayUrl || "your URL"}
              </span>
              /
              <span class="variable-chip">{getAssetsFolderName(store.project.name)}</span>
              /
            </span>
          </p>
        ) : null}
      </div>
    </>
  );
}
