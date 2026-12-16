import { getStore } from "./store";
import { PlaybackVar } from "./typings";
import { Variable, VariableValue } from "./schema/project";

/** The value a variable starts each playthrough with */
export function startingValueFor(variable: Variable): VariableValue {
  switch (variable.varType) {
    case "string":
      return typeof variable.startingValue === "undefined"
        ? ""
        : variable.startingValue;
    case "number":
      return typeof variable.startingValue === "undefined"
        ? NaN
        : variable.startingValue;
    case "boolean":
      return typeof variable.startingValue === "undefined"
        ? true
        : variable.startingValue;
  }
}

/** (Re)set every playback variable to its project-defined starting value */
export function resetVariablesToStartingValues() {
  const store = getStore();
  store.project.variables.items.forEach((variable) => {
    const playbackVar = store.playback.variables.items.find(
      (v) => v.id === variable.id
    );
    if (playbackVar) playbackVar.value = startingValueFor(variable);
  });
}

export function setVariable(varId: string, valueToSet: PlaybackVar["value"]) {
  const store = getStore();
  const variables = store.playback.variables;
  variables.items.forEach((variable: PlaybackVar) => {
    if (variable.id === varId) {
      variable.value = valueToSet;
    }
  });
}
