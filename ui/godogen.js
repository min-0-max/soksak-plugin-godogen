// The godogen surface page (docs/group.md#surface). The functions of the surface are added by the checklist items D8 to D13; this
// module holds the view bridge and the one error display path of the page.
import { createViewBridge } from "@soksak/plugin-api/view";

// Errors of this page go through the one display path of the view: the bridge writes each one to the application log.
const bridge = createViewBridge({
  handler: window.webkit.messageHandlers["sok-view"],
  report: (event) => {
    if (event.kind === "open-calls") return;
    showError(event.where ?? "godogen", event.text ?? event.kind);
  },
});

function showError(where, error) {
  const text = error instanceof Error ? error.message : String(error);
  bridge.runtime.error(where, text).catch((failure) => console.error(`godogen could not write an error: ${failure}`));
}
