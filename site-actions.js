// Registers Harbour Diner's operations with the agent runtime.
import { App } from "./script.js";
import { Menu } from "./js/menu.js";

const FIND_INPUT = {
  type: "object",
  additionalProperties: false,
  required: ["diets", "avoidAllergens"],
  properties: {
    diets: { type: "array", items: { type: "string", enum: Menu.DIETS }, description: "Diets every dish must fit. Empty for none." },
    avoidAllergens: { type: "array", items: { type: "string", enum: Menu.ALLERGENS }, description: "Allergens no dish may contain. Empty for none." },
  },
};

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_menu",
      description: "Read the diner's dishes with prices, diet labels and allergens, the diets and allergens the menu is labelled for, and the page's facts: hours, the kitchen note and how to order. Changes nothing. Call it before answering about dishes, prices or hours.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "find_dishes",
      description: "Split the menu into dishes that fit given diets and avoid given allergens, and dishes that do not, each with the reason. The site's own rule decides, so use it instead of filtering yourself. Use only values the menu is labelled for; if the visitor's own words name something else, say the menu is not labelled for it. Call it only when the visitor asks which dishes fit. On the page it also greys out the dishes that do not fit, which the visitor can undo with the filter boxes. Always pass on the kitchen note with the result.",
      effect: "write",
      inputSchema: FIND_INPUT,
      execute: (args) => App.page.findDishes(args.diets, args.avoidAllergens),
    });
  }
}

export const registerActions = SiteActions.registerActions;
