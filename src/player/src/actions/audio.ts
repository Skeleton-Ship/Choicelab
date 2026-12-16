import { ActionDone, ActionForPlayback } from "../typings";
import { registerMedia, mediaEnded } from "../media";
import { setCaptionsSource } from "../captions";
import { assetUrl, captionsUrl } from "../utils/assets";

const action = {
  render: (action: ActionForPlayback<"audio">, done: ActionDone) => {
    let audio = document.createElement("audio");
    const src = assetUrl(action.props.source ?? "");
    audio.setAttribute("src", src);
    audio.setAttribute("playsinline", "");
    let endCell = false;
    if (action.props.hasOwnProperty("endCell")) {
      endCell = action.props.endCell;
    }

    const vttUrl = action.props.captions
      ? captionsUrl(action.props.captions)
      : null;
    setCaptionsSource(audio, vttUrl);

    registerMedia({
      id: action.id,
      type: "audio",
      el: audio,
    });
    audio.addEventListener(
      "ended",
      () => {
        mediaEnded(action.id);
        done({
          forceEnd: endCell,
        });
      },
      { once: true }
    );
  },
};

export { action };
