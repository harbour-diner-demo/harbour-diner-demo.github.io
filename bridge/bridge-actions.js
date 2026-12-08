// The reads Harbour Diner shares with other agent sites. Both return only what the
// public page shows, so every site may call them.
import { Menu } from "../js/menu.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_menu",
      description: "Read the diner's dishes with prices, diet labels and allergens, the diets and allergens the menu is labelled for, and the page's facts: hours, the kitchen note and how to order. Changes nothing. Call it before answering about dishes, prices or hours.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Menu.getState(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
