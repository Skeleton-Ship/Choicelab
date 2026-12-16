import { Sequence, AnyNode } from "./schema/project";
import { getStore } from "./store";
import { log, warn, error } from "./logging";
import { runCell } from "./cell";
import { runBranch } from "./branch";
import { clearHistory } from "./history";
import { resetVariablesToStartingValues } from "./variables";

export function getSequenceStart(sequence: Sequence) {
  let startNode;
  // See if there's a start node we should be at
  const urlParams = new URLSearchParams(window.location.search);
  const startNodeId = urlParams.get("start");
  if (startNodeId) {
    startNode = getNode(startNodeId);
    if (startNode && startNode.type === "cell") {
      return startNode;
    } else {
      warn(
        `The node ${startNodeId} could not be used as a start point. It may be a branch, or its ID may not be correct.`
      );
    }
  }
  sequence.nodes.forEach((node) => {
    if (node.type === "start") {
      startNode = node;
    }
  });
  return startNode;
}

export function getNode(nodeId: string): AnyNode | false {
  const store = getStore();
  let foundNode: AnyNode | false = false;
  store.project.sequences.forEach((sequence) => {
    sequence.nodes.forEach((node) => {
      if (node.id === nodeId) {
        foundNode = node;
      }
    });
  });
  return foundNode;
}

/**
 * Returns the story to its start (Project Settings → General → "Return to
 * start"), beginning a fresh playthrough: playback state, variables, and
 * history are reset the way a fresh load would be, and background media from
 * the finished playthrough is stopped so it doesn't stack on the next one.
 */
function returnToStart() {
  const store = getStore();
  // A cell that just played set currentCell; clearing it both permits the
  // start cell to play again and marks that a restart is underway. If the
  // story ends again before any cell plays (a start path that dead-ends
  // without reaching a cell), the guard in navigate() stops instead of
  // restarting in a tight loop.
  store.playback.currentCell = "";
  store.playback.history.points = [];
  store.playback.history.cursor = -1;
  // The finished playthrough isn't remembered, so playback won't resume from it
  clearHistory();
  resetVariablesToStartingValues();
  // Stop background media, which otherwise persists across cells by design
  store.playback.rootEl
    .querySelectorAll(".cl-background-media")
    .forEach((el) => {
      (el as HTMLMediaElement).pause();
      el.parentNode?.removeChild(el);
    });
  store.playback.backgroundAudio = {};
  store.playback.backgroundVideo = {};
  store.playback.media.pendingBackgroundMedia = [];
  const startNode = getSequenceStart(store.project.sequences[0]);
  if (!startNode) {
    warn("No starting node found, so the project can't return to start.");
    return;
  }
  if (startNode.type === "cell") {
    navigate(startNode, true);
  } else {
    navigate(startNode);
  }
}

export function navigate(item: AnyNode, forceStart?: boolean) {
  let nextNodeId = "";
  switch (item.type) {
    case "cell":
      if (forceStart === true) {
        runCell(item);
        return;
      }
      nextNodeId = item.link.to;
      break;
    case "start":
      nextNodeId = item.link.to;
      break;
    case "branch":
      nextNodeId = runBranch(item);
      break;
  }
  if (nextNodeId === "") {
    const store = getStore();
    const ending = store.project.settings?.ending;
    // currentCell is empty when no cell has played since the last restart,
    // i.e. the start path dead-ends before reaching a cell; restarting then
    // would loop forever without playing anything
    if (ending?.action === "returnToStart" && store.playback.currentCell !== "") {
      log("End of project path. Returning to start.");
      returnToStart();
    } else {
      log(`End of project path.`);
    }
    return;
  }
  const nextNode = getNode(nextNodeId);
  if (!nextNode) {
    warn(
      `A node with the id ${nextNodeId} wasn't found, so the project ended.`
    );
    return;
  }
  // log(nextNode);
  switch (nextNode.type) {
    case "cell":
      runCell(nextNode);
      break;
    case "branch":
    case "start":
      navigate(nextNode);
      break;
    default:
      error(`Unknown node type:`, nextNode);
      return;
  }
}
