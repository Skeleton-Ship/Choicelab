import { getStore, getViewStore } from "../data/dataStore";
import { emit } from "@tauri-apps/api/event";
import { Store } from "../typings";
import { getCell } from "../data/getData";
import { stringify } from "../utils/stringify";
import { getProjectWindowLabel } from "../utils/getProjectWindowLabel";
import { loadPreviewFrame } from "./previewFrames";
import { updatePreviewFonts } from "./updatePreviewFonts";
import { resolveAssetsForPreview } from "./resolveAssetsForPlayer";
import { getProjectCachePath } from "../fs/projectCache";
import { patchPlayerHTML, playerHTMLDefault, playerCSSDefault, playerJSDefault, getBackgroundColor } from "../fs/createWebDir";

function getPreviewId(store: Store) {
  const viewStore = getViewStore();
  const selectedNodes = viewStore.selectedNodes;
  const thisNode = selectedNodes[0];
  let previewId: string | false = false;
  if (thisNode) {
    if (thisNode.type === "cell") {
      previewId = thisNode.id;
    }
    if (thisNode.type === "branch") {
      const selectedStem = viewStore.selectedStem;
      if (selectedStem) {
        const linkedCell = getCell(selectedStem.link.to, store);
        if (linkedCell) {
          previewId = linkedCell.id;
        }
      }
    }
  }
  return previewId;
}

export async function updatePreview() {
  const store = getStore();
  const port = getViewStore().previewPort;
  // Update project files in Tauri
  // Resolve asset registry IDs back to filenames for the player, and keep
  // asset loading local (the preview server serves the project's own files)
  const projectPath = store.projectPath;
  const playerProject = resolveAssetsForPreview(store.project);
  emit("update-preview", {
    projectPath: projectPath,
    projectLabel: getProjectWindowLabel(projectPath),
    projectData: stringify(playerProject),
  });
  // Re-write index.html with the current background color so it's set before JS runs
  const label = getProjectWindowLabel(projectPath);
  const previewPath = await getProjectCachePath(projectPath, "Preview");
  emit("save-text-file", { name: "index.html", contents: patchPlayerHTML(playerHTMLDefault, getBackgroundColor()), path: previewPath, label });
  emit("save-text-file", { name: "choicelab.js", contents: playerJSDefault, path: previewPath, label });
  emit("save-text-file", { name: "choicelab.css", contents: playerCSSDefault, path: previewPath, label });
  // Update preview fonts (skips work if font families haven't changed)
  updatePreviewFonts();
  // Get currently selected node
  const previewUrl = new URL(
    `http://localhost:${port}?time=${Date.now()}&startMediaOnLoad=false`
  );
  const previewId = getPreviewId(store);
  if (previewId !== false) {
    previewUrl.searchParams.set("start", previewId);
  }
  // Update app frame
  loadPreviewFrame(previewUrl.toString());
}
