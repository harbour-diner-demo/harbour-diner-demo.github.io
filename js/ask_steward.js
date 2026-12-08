// The keyless way in: a plain button that asks the visitor's Pocket Steward for diet and allergens.
// It calls the steward's own bridge action directly, with no model in between. The steward's window
// is still where the visitor ticks what leaves; this page only gets what was ticked.
import { Menu } from "./menu.js";

export class StewardAsk {
  static FIELDS = ["diet", "allergens"];

  static PURPOSE = "to find dishes you can eat at Harbour Diner";

  /** The steward's bridge page, from the link this page already shows. */
  static bridgeUrl(stewardHome) {
    return new URL("bridge/action-bridge.html", stewardHome).href;
  }

  /**
   * Turn what the visitor wrote on the steward into this menu's filter words.
   * Only exact menu words count. Anything else is returned in unknown, for the visitor to read.
   *
   * :param text: A released value such as "vegetarian, halal" or "peanuts and sesame".
   * :param known: The words this menu can filter by.
   */
  static words(text, known) {
    const parts = String(text || "").toLowerCase().split(/,|;|\/|\band\b|\n/).map((part) => part.trim()).filter(Boolean);
    return {
      known: known.filter((word) => parts.includes(word)),
      unknown: parts.filter((part) => !known.includes(part)),
    };
  }

  /** The filter and the sentence to show for one answer from the steward. */
  static read(answer) {
    if (!answer || answer.ok !== true) {
      return { ok: false, message: `Pocket Steward released nothing${answer?.reason ? `: ${answer.reason}` : "."} You can tick the boxes above yourself.` };
    }
    const released = answer.released || {};
    const diet = StewardAsk.words(released.diet, Menu.DIETS);
    const avoid = StewardAsk.words(released.allergens, Menu.ALLERGENS);
    const names = Object.keys(released);
    const unknown = [...diet.unknown, ...avoid.unknown];
    let message = `Pocket Steward released ${names.join(" and ")} (${answer.reference}). The boxes above now show it.`;
    if (unknown.length > 0) {
      message += ` This menu has no filter for: ${unknown.join(", ")}. Tell the staff when you order.`;
    }
    return { ok: true, diets: diet.known, avoidAllergens: avoid.known, message: message };
  }

  /** The wire protocol of the runtime's action bridge (runtime/action-transport.js, line 6). */
  static PROTOCOL = "nsdeploy-actions-v1";

  static WAIT_MS = 180000;

  /** The message that asks the steward's bridge to run release_fields. */
  static message(id) {
    return {
      id: id,
      type: "execute",
      name: "release_fields",
      args: { fields: [...StewardAsk.FIELDS], purpose: StewardAsk.PURPOSE },
      requestId: globalThis.crypto.randomUUID(),
    };
  }

  /**
   * Ask the steward through a window this page's own button just opened.
   * The page opens the window inside the click, so the browser treats it as the visitor's own act;
   * this method then does the same handshake as the runtime's ActionBridgeClient
   * (the bridge announces "ready", the caller answers "connect" with a message port).
   *
   * :param popup: The window opened on bridgeUrl(stewardHome).
   * :param host: The object that receives window messages; the page's own window.
   */
  static ask(popup, stewardHome, host = globalThis) {
    const origin = new URL(stewardHome).origin;
    return new Promise((resolve, reject) => {
      let port = null;
      const stop = (action, value) => {
        clearTimeout(timer);
        clearInterval(watch);
        host.removeEventListener("message", receive);
        port?.close();
        action(value);
      };
      const timer = setTimeout(() => stop(reject, new Error("Pocket Steward did not answer in time. Nothing was received.")), StewardAsk.WAIT_MS);
      const watch = setInterval(() => {
        if (popup.closed) {
          stop(resolve, { ok: false, reason: "The window was closed before anything was released." });
        }
      }, 500);
      const receive = (event) => {
        if (port || event.source !== popup || event.origin !== origin || event.data?.protocol !== StewardAsk.PROTOCOL || event.data?.type !== "ready") {
          return;
        }
        const channel = new MessageChannel();
        port = channel.port1;
        port.onmessage = ({ data }) => {
          if (data?.id !== 1) {
            return;
          }
          if (data.ok) {
            stop(resolve, data.value);
          } else {
            stop(reject, new Error(data.error));
          }
        };
        popup.postMessage({ protocol: StewardAsk.PROTOCOL, type: "connect" }, origin, [channel.port2]);
        port.postMessage(StewardAsk.message(1));
      };
      host.addEventListener("message", receive);
    });
  }
}
