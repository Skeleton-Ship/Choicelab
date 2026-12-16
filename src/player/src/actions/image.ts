import { ActionDone, ActionForPlayback } from "../typings";
import { render, createActionWrapper, clear } from "../rendering";
import { assetUrl } from "../utils/assets";

const action = {
  render: (action: ActionForPlayback<"image">, done: ActionDone) => {
    let imageParent = createActionWrapper("figure", action);
    let image = document.createElement("img");
    const src = assetUrl(action.props.source);
    image.setAttribute("src", src);
    image.setAttribute("alt", action.props.alt);
    imageParent.appendChild(image);
    render(imageParent, action);
    done();
  },
  clear: (action: ActionForPlayback<"image">) => {
    clear(action);
  },
};

export { action };
