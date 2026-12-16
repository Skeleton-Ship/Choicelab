import { invoke } from "@tauri-apps/api/core";
import { basename, dirname, join } from "@tauri-apps/api/path";
import { message } from "@tauri-apps/plugin-dialog";
import playerHTMLDefault from "@surfgreen/choicelab-player-html5/dist/index.html?raw";
import { getStore } from "../data/dataStore";
import { resolveAssetsForPlayer } from "../preview/resolveAssetsForPlayer";
import { writeFontsToDir } from "../preview/updatePreviewFonts";
import { patchPlayerHTML, playerCSSDefault, playerJSDefault, getBackgroundColor } from "./createWebDir";
import { stringify } from "../utils/stringify";
import { slugify } from "../utils/slugify";
import { getDialogText } from "../utils/dialogText";
import { showFileErrorMessage } from "./saveErrorDialog";

export function getExportDirName(projectName: string): string {
  return slugify(projectName);
}

/**
 * Name of the folder assets are exported into for projects whose assets are
 * hosted at another location (Project Settings → Exporting). Unique per
 * project, so the author uploads the whole folder as-is; the player builds
 * asset URLs from it (written into the exported project data).
 */
export function getAssetsFolderName(projectName: string): string {
  return `${slugify(projectName)}_assets`;
}

/** Export the project for the web into `exportDir`, telling the author if it fails. */
export async function exportProject(exportDir: string): Promise<void> {
  const store = getStore();
  const folderName = await basename(exportDir);

  // When assets are hosted elsewhere, they're exported into a sibling folder
  // named after the project, for the author to upload to that location
  let assetsExportDir: string | null = null;
  let assetsFolderName: string | null = null;
  const exporting = store.project.settings.exporting;
  if (exporting.assets === "remote") {
    if (!exporting.assetsBaseUrl.trim()) {
      const dialog = getDialogText(
        "No asset URL set",
        "This project loads its assets from another location, but no URL is set.",
        "Set one in Project Settings \u2192 Exporting, or choose \"With project files\" there instead."
      );
      await message(dialog.message, { title: dialog.title, kind: "warning" });
      return;
    }
    assetsFolderName = getAssetsFolderName(store.project.name);
    const parentDir = await dirname(exportDir);
    assetsExportDir = await join(parentDir, assetsFolderName);
  }

  let failedFonts: string[];
  try {
    // The exported project data carries the assets folder name, so the player
    // can build URLs to it (the editor's saved copy never includes it)
    const playerProject = resolveAssetsForPlayer(store.project);
    if (assetsFolderName) {
      playerProject.settings.exporting.assetsFolderName = assetsFolderName;
    }
    await invoke("export_project", {
      projectPath: store.projectPath,
      projectData: stringify(playerProject),
      exportDir,
      assetsExportDir,
      files: [
        { name: "index.html", contents: patchPlayerHTML(playerHTMLDefault, getBackgroundColor()) },
        { name: "choicelab.css", contents: playerCSSDefault },
        { name: "choicelab.js", contents: playerJSDefault },
      ],
    });
    failedFonts = await writeFontsToDir(exportDir);
  } catch (error) {
    await showFileErrorMessage(error, folderName, "Couldn't export project");
    return;
  }
  if (failedFonts.length > 0) {
    // The export works, but will show substitute fonts
    const dialog = getDialogText(
      "Some fonts are missing",
      "Some fonts couldn't be included in the export.",
      `The exported project will use substitute fonts instead of ${failedFonts.join(", ")}. Check your internet connection, then export again.`
    );
    await message(dialog.message, { title: dialog.title, kind: "warning" });
  }
}
