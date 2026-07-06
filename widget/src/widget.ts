/**
 * Embeddable chat widget. Bundled to public/widget.js (IIFE) via esbuild —
 * see package.json's "build:widget" script. Any site embeds it with:
 *
 *   <script src="https://your-app.example.com/widget.js" async></script>
 *
 * The bubble/panel chrome lives entirely in this script; the panel's content
 * is an <iframe> pointing back at this same app's /widget-frame route, so the
 * actual chat traffic is same-origin and needs no CORS configuration.
 */
(function () {
  // Must be read synchronously at the top level — by the time any deferred
  // callback (e.g. a DOMContentLoaded listener) runs, document.currentScript
  // is no longer set, even for the script that's currently being parsed.
  const CURRENT_SCRIPT = document.currentScript as HTMLScriptElement | null;
  const explicitBaseUrl = CURRENT_SCRIPT?.getAttribute("data-base-url");
  const scriptOrigin = CURRENT_SCRIPT?.src ? new URL(CURRENT_SCRIPT.src).origin : "";
  const baseUrl = explicitBaseUrl || scriptOrigin;

  if (!baseUrl) {
    console.error(
      "[chat-widget] Could not determine the app origin. Add data-base-url to the <script> tag."
    );
    return;
  }

  const BUBBLE_SIZE = 60;
  const PANEL_WIDTH = 360;
  const PANEL_HEIGHT = 520;

  let isOpen = false;
  let panel: HTMLDivElement | null = null;

  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .cb-widget-bubble {
        position: fixed; bottom: 20px; right: 20px; width: ${BUBBLE_SIZE}px; height: ${BUBBLE_SIZE}px;
        border-radius: 50%; background: #2563eb; color: #fff; border: none; cursor: pointer;
        box-shadow: 0 4px 14px rgba(0,0,0,0.25); z-index: 999999; font-size: 26px; line-height: 1;
        display: flex; align-items: center; justify-content: center; padding: 0;
      }
      .cb-widget-bubble:hover { background: #1d4ed8; }
      .cb-widget-panel {
        position: fixed; bottom: ${BUBBLE_SIZE + 30}px; right: 20px;
        width: ${PANEL_WIDTH}px; height: ${PANEL_HEIGHT}px; max-height: calc(100vh - 120px);
        border-radius: 16px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.3);
        z-index: 999999; background: #fff; display: none;
      }
      .cb-widget-panel.cb-open { display: block; }
      .cb-widget-panel iframe { width: 100%; height: 100%; border: none; display: block; }
      @media (max-width: 480px) {
        .cb-widget-panel { width: calc(100vw - 24px); right: 12px; left: 12px; height: calc(100vh - 120px); }
      }
    `;
    document.head.appendChild(style);
  }

  function createPanel(): HTMLDivElement {
    const el = document.createElement("div");
    el.className = "cb-widget-panel";

    const iframe = document.createElement("iframe");
    iframe.src = `${baseUrl}/widget-frame`;
    iframe.title = "Chat";
    el.appendChild(iframe);

    document.body.appendChild(el);
    return el;
  }

  function toggle() {
    isOpen = !isOpen;
    if (!panel) panel = createPanel();
    panel.classList.toggle("cb-open", isOpen);
  }

  function createBubble() {
    const button = document.createElement("button");
    button.className = "cb-widget-bubble";
    button.setAttribute("aria-label", "Open chat");
    button.textContent = "💬";
    button.addEventListener("click", toggle);
    document.body.appendChild(button);
  }

  function init() {
    injectStyles();
    createBubble();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
