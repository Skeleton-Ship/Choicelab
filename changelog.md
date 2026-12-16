# Changelog

## [draft] 1.2.1

#### New features

- You can now **choose where a project's assets live when you export**. In Project Settings → Exporting, keep assets with the project's files as before, or host them at another location — like S3 or a CDN — and the player will load them from there. Exporting for another location places your assets in a separate folder next to the exported project, ready to upload.
- You can now **choose what happens when a story ends**. In Project Settings → General, keep the current behavior, or have the story return to its start and play again — useful for kiosks and looping presentations. The project's saved history is cleared when it returns to start, so playback doesn't resume from the finished playthrough.

## 1.2

### 2026-11-14

#### New features

- You can now **insert a variable into Text and Button labels.** Type _{_ or choose _Edit → Insert Variable_ to insert one, and it will fill in the value in the player. Variable names will stay up to date even if the variable is renamed.
- Variable names are more flexible — allowing spaces and capital letters — and appear as regular text instead of code.
- You can now **cut, copy, and paste individual actions** within the same cell or to a different one.
- You can now check for updates at any time with **Choicelab → Check for Updates...** on macOS, or **Help → Check for Updates...** on Windows.

#### Enhancements

- Opening a project that was saved with a newer version of Choicelab now explains that an update is needed, instead of opening it incorrectly.
- Scrollbars throughout the app are now smaller and cleaner, and respect the system's increase-contrast setting.
- Adding media files to a project, previewing them in the editor, and opening projects that contain media are faster and use much less memory and disk space.
- Body text now shows as separate paragraphs, with **Shift-Return** adding a line break within one.
- New variables and rules now scroll into view and auto-select their name for easier input.
- Deleting a variable that's used by actions, text, or branch stems
  now asks for confirmation first, and shows how many places use it.
- When setting a node's link, pressing Escape now cancels the action, the panel's positioning is improved, and linkable nodes are now easier to see.
- A No Match stem is now optional, and can be deleted like any other stem. To add one, press **Add No-Match Stem** at the bottom of the branch inspector, Option-click a branch's **+** button, or hold down Option while navigating the Project menu.
- New branches now start with a single empty stem, instead of a **No Match** stem.
- Clicking a rule in the Rules pane now selects its branch stem in the flowchart, matching the existing behavior in the other direction.
- In the flowchart, text actions now appear in bold only when their role is Heading or Subheading, so body text is easier to tell apart.
- Leading and trailing spaces are now automatically trimmed from text values in rules and in actions that set a variable (which could lead to conditions that look correct but fail to match).
- On Windows, a project window's title now starts with an asterisk (\*) when it has unsaved changes.
- If Choicelab stops working unexpectedly, it now explains what happened and offers to reload, auto-saving your changes first.
- You can now undo and redo project settings.
- Various improvements to reliability of auto-save, export, and project creation and loading.
- Choicelab no longer offers an update that your computer's operating system can't run. **Check for Updates...** explains when this is the case.
- A new About window (the Choicelab menu on Mac, Help on Windows) will show you the current version of the app.
- Various under-the-hood improvements to project handling, undo/redo, copy/paste, app update security, as well as app frameworks and dependencies.

#### Fixes

- Choosing the currently open project from **Open Recent** no longer prompts you to close and reopen it.
- The preview no longer flashes when opened or refreshed.
- Fixed an issue on macOS where opening a project with media could leave the app unresponsive and lead to an unexpected window appearance.
- On Windows, keyboard shortcuts for menu commands now work reliably (after, uh, not working at all).
- Changing a variable's type to Number no longer incorrectly keeps its previous starting value, and will now reset to 0.
- Deleting a variable now removes the variable from any actions or rules that used it.
- Fixed an issue where a rule using **!=** with a number variable matched when the values were equal, instead of when they were different.
- Fixed an issue where adding a large media file could incorrectly show a warning about downloading it from the cloud.
- Cached media files are now properly removed from disk.
- Fixed a few rare instances where auto-save, undo, and the preview could stop working when a project 1) is stored in deeply nested folders, 2) has a project with a similar name, or 3) was modified by cleanup or sync applications.
- Fixed an issue where a project could appear saved, and close without warning, when it actually couldn't be saved.
- Fixed an issue where **Save As** could close the open project without saving it if the new location couldn't be written to.
- Fixed a few rare crashes that could happen when a window closed while it was still loading.
- The Custom CSS editor in Project Settings now correctly responds to deletions and undo/redo.
- Fixed an issue where changing a project setting cleared the undo history, so earlier changes in the flowchart couldn't be undone.

## 1.1

### 2026-05-16

#### New features

- Projects now **auto-save**, and will offer to restore the auto-saved version if Choicelab quits unexpectedly.
- Added **Open Recent** and **Save As** commands to the menu.

#### Enhancements

- The prompt to save a project now shows the standard Save, Don't Save, and Cancel commands.
- Captions will now appear for media when a WebVTT (.vtt) file is slotted.
- When slotting an action into a cell, the cell pane will now scroll to the action, highlight its addition, and focus the first input element.
- Text fields now support undo/redo while editing, not just after saving.
- Audio and video actions in the editor will now indicate when they're loading.
- Improved performance of text editing when dealing with large flowcharts.
- Improved reliability of undo/redo.

#### Fixes

- Fixed an issue where pressing Delete while the preview window was open would cause the editor to...completely disappear and make the app unusable. (!)
- Fixed an issue where Choicelab would refuse to quit if only the launcher was open.
- The launcher no longer enables project-specific menu items that aren't relevant to that window.
- Fixed an issue with the positioning and appearance of disconnected branch cells.
- Fixed the keyboard shortcuts for Delete Node and Delete Branch Stem.
- If slotting a cloud-based file fails, Choicelab will now show a help message and cancel the operation, instead of hanging.
- Projects played back locally will now automatically reset their playback history when uploaded to a web server.

## 1.0.2

### 2026-05-08

#### New features

- Choicelab now features a **consistent aspect ratio** and **more flexible element positioning**. Your project will look the same on any device, at any size.
- **Note**: Due to the new element positioning, the grid has been removed. Existing grid elements will be back-ported into approximate positions.
- Actions are now sorted into three categories: **Timeline** (actions that affect a cell's duration), **Interact** (actions the viewer/player will interact with), and **Event** (instantaneous events on the timeline).

#### Fixes

- Fixed an issue that caused opening the app to crash on Macs with Intel processors.
- Improved label text for cell settings.
- Improved label text for video and audio actions force-ending cells.
- The text in selected toolbar buttons is now easier to read in dark mode.
- Autofill will no longer generate duplicate values for button labels.
- Font picker labels will no longer overflow the dropdown.

## 1.0.1

### 2026-05-07

#### Enhancements

- The Assets folder is more flexible: the app will no longer warn if unregistered assets are in the folder, and you can register assets nested in folders while preserving their original position.
- The app will warn if it's unable to auto-update, with a prompt to download the newest version from the website.

#### Fixes

- Font sizes now correctly default to preset values, not the internal CSS variables.
- Fixed an issue where headings and subheadings weren't being properly rendered or styled.

## 1.0.0

### 2026-05-02

#### New features

- **Autofill** can analyze input buttons in a cell and automatically create variables and branch stems. Qualifying cells will show an "Autofill" button in the inspector, as well as enable a command in the Project menu.
- **Appearance controls** let you customize the look and feel of a project. Change the font, background color, the look of input buttons, and even add custom CSS to your project.
- **Background audio and video** actions let you persist media across cells: useful for ambience and video backgrounds.
- **Exporting a project** is finally possible. An export will bundle your project, any assets, and the Choicelab player into a single directory you can upload to your own site, or a service like itch.io.
- **Windows support** is here! Use Choicelab on Windows 11, with the same functionality as the Mac version.

#### Enhancements

- The help menu now includes a link to Choicelab's documentation, website, and GitHub repository.
- Choicelab is now officially licensed under the GPLv3 (for the app), and the MIT License (for the player). See the GitHub repository link for more details.
- The app now follows the system accent color for certain controls.
- Improved the appearance of the app icon, the launcher, and the app toolbar icons.
- The inspector now notifies if a cell will play very quickly (because it has visual elements, but no media or input actions to anchor them).
- In the flowchart and toolbar, the app now follows the system contrast setting.
- The app will now close when all windows are closed.
- Video actions can now be muted, set their build appearance, as well as be set to _cover_ the whole screen, or _contain_ themselves in the viewport.
- Video and audio actions now have the ability to force a cell to end (useful for setting a timer on player choices).
- Buttons now show the label "Continue" by default.

#### Fixes

- Certain controls will now blur when a window isn't focused.
- The timed actions pane will now only appear when there are qualifying actions in the cell.
- Renaming the project file on disk will now correctly rename the project on save, and not generate a duplicate with the old name.
- Fixed an issue where a cell's settings wouldn't always show the correct values.
- Fixed an issue where text fields with quotes would show an escape character on open.
- Fixed an issue where a missing Assets folder would cause the app to stop working.
- Fixed an issue where it wasn't possible to type decimals into qualifying number fields.

## 0.6

### 2025-07-16

- The app now supports **automatic updates**, and will prompt when a new version is available.
- You can see what's new in Choicelab by going to Help → Release Notes.
- Now in beta: Visual elements (like text) can be positioned in a 3x3 grid, using the Position control.
- **Important**: Choicelab projects now end in `.clx` instead of `.json`, and the `assets` folder has been renamed `Assets`. In Choicelab, the CLX file is now what you select when opening a project.
- You can also now open CLX files from the Finder (as long as Choicelab is currently closed).
- The default project window size is now larger, and the minimum size has been increased slightly.
- Fixed some issues related to automatic media playback.

## 0.5.2

### 2025-05-28

- Media files displayed in the sidebar now load much faster.
- Fixed an issue that caused the Window and Help menus to constantly disappear and re-appear.
- Fixed an issue that caused the preview window to not show the correct cell when navigating from a branch to a cell.

## 0.5.1

### 2025-05-27

- Fixed an issue that caused some text to not appear in preview.
- Fixed an issue where toggling preview on a non-start cell wouldn't show the selected cell until selected again.

## 0.5.0

### 2025-05-27

- The Choicelab player now supports timeable actions.
- Previewing has been improved, so you can now:
  - Preview from any cell, not just the start
  - See the preview embedded in the main window
  - Open the preview in your full browser, instead of a limited window
- The Window menu now includes all of the standard macOS commands.
- The title bar in a project window will now reflect when the project has been edited but not saved.
- Web previews will now automatically update to the latest player version when a project is loaded.
- Improved the appearance of the actions list in a cell.
- Fixed an issue where some visual elements (waveforms and icons) would not load.
- Fixed an issue where multi-line text fields would not refresh when invoking undo/redo.

## 0.4.0

### 2025-04-17

- Internal: Players can now add their own props to actions.
- In the editor, timeable actions (text, images, inputs) can now be timed to media actions (video, audio).
  - Player support is forthcoming!
- Added waveforms for slotted audio actions.

## 0.3.0

### 2024-08-27

- First version of preview functionality. Press the ▶️ button in the toolbar to open the project in a web view, and test a project from its start point.
- Cells now feature transition time and navigation point settings that allow for greater control over the pacing and navigation of a project.
- Improved the flowchart appearance, including decreasing the gap between nodes and making some elements responsive to the view size.
- Available actions now appear in a more compact view, to allow room for cell settings and more room for action editing.
- Revised text roles to Title, Heading, Subheading, and Body Text instead of HTML tags.
- A placeholder message will now be shown if there are no actions in a cell.
- Fixed an issue where actions that control variables would not automatically set a default value.

## 0.2.2

### 2024-08-12

- Fixed an issue where numbers added to rules would not parse correctly.

## 0.2.1

### 2024-08-11

- Fixed an issue where special characters (like double quotes, and newlines) weren't properly escaped during project save.

## 0.2.0

### 2024-08-11

- Add support for the Silence action, which can eventually be used to time visual elements without any accompanying audio or video.

## 0.1.3

### 2024-01-17

- Fixed an issue where the new project dialog would not open in macOS Ventura.

## 0.1.2

### 2024-01-04

- Fixed an issue that resulted in projects not opening in macOS Monterey and older.

## 0.1.1

### 2024-01-03

- No-match branch stems now appear last in the branch order, and are deletable with the shortcut Cmd+Option+Del.

## 0.1.0

### 2024-01-03

- Initial release.
