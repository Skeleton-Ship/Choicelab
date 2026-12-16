import { getStore } from "../store";

/**
 * URL for an asset file. Assets live in an "Assets" folder next to the
 * project data, or — when the project is configured for it (Project Settings
 * → Exporting) — inside the exported assets folder at a remote base URL.
 */
export function assetUrl(fileName: string): string {
  const store = getStore();
  const exporting = store.project.settings?.exporting;
  if (exporting?.assets === "remote" && exporting.assetsBaseUrl) {
    const base = exporting.assetsBaseUrl.replace(/\/+$/, "");
    const folder = exporting.assetsFolderName || "Assets";
    return `${base}/${folder}/${fileName}`;
  }
  return store.project.projectPath + "/Assets/" + fileName;
}

/**
 * URL for a caption file. Unlike other assets, captions always load from the
 * project folder: browsers won't load WebVTT files from a different origin
 * than the page, so they can't be hosted at a remote assets location.
 */
export function captionsUrl(fileName: string): string {
  const store = getStore();
  return store.project.projectPath + "/Assets/" + fileName;
}
