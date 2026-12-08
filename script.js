// Harbour Diner's page. The filter form and the assistant both call App.page.
import { Menu } from "./js/menu.js";
import { StewardAsk } from "./js/ask_steward.js";

class Page {
  getState() {
    return Menu.getState();
  }

  findDishes(diets, avoidAllergens) {
    const out = Menu.findDishes(diets, avoidAllergens);
    if (out.ok) {
      this.tick(diets, avoidAllergens);
      this.draw(out);
    }
    return out;
  }

  /**
   * Make the filter boxes show the filter in use, also when the assistant set it,
   * so the visitor sees why dishes are greyed out and can untick to undo it.
   */
  tick(diets = [], avoidAllergens = []) {
    if (typeof document === "undefined") {
      return;
    }
    for (const input of document.querySelectorAll("#filter-form input[type=checkbox]")) {
      const chosen = input.name === "diets" ? diets : avoidAllergens;
      input.checked = chosen.includes(input.value);
    }
  }

  /** Draw the menu table, greying out dishes that a filter excludes. */
  draw(filter = null) {
    if (typeof document === "undefined") {
      return;
    }
    const body = document.querySelector("#menu-rows");
    if (!body) {
      return;
    }
    body.replaceChildren();
    const out = new Map((filter?.excluded || []).map((dish) => [dish.id, dish.why]));
    for (const dish of Menu.DISHES) {
      const row = document.createElement("tr");
      if (out.has(dish.id)) {
        row.className = "excluded";
      }
      const cells = [dish.name, `${dish.price} ${Menu.FACTS.currency}`, dish.diets.join(", ") || "none", dish.allergens.join(", ") || "none listed", out.get(dish.id) || ""];
      for (const text of cells) {
        const cell = document.createElement("td");
        cell.textContent = text;
        row.append(cell);
      }
      body.append(row);
    }
    const status = document.querySelector("#filter-status");
    if (status) {
      status.textContent = filter ? `${filter.fits.length} of ${Menu.DISHES.length} dishes fit.` : "";
    }
  }

  mount() {
    const form = document.querySelector("#filter-form");
    const boxes = (name, values, target) => {
      for (const value of values) {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = name;
        input.value = value;
        label.append(input, ` ${value}`);
        target.append(label);
      }
    };
    boxes("diets", Menu.DIETS, document.querySelector("#diet-boxes"));
    boxes("avoid", Menu.ALLERGENS, document.querySelector("#allergen-boxes"));
    const picked = (name) => [...form.querySelectorAll(`input[name=${name}]:checked`)].map((input) => input.value);
    form.addEventListener("change", () => this.findDishes(picked("diets"), picked("avoid")));
    for (const [id, key] of [["#hours", "hours"], ["#kitchen-note", "kitchenNote"], ["#ordering", "ordering"]]) {
      document.querySelector(id).textContent = Menu.FACTS[key];
    }
    this.draw();
    this.mountAsk();
  }

  /** The button that asks the visitor's Pocket Steward directly, without the assistant. */
  mountAsk() {
    const button = document.querySelector("#ask-steward");
    const status = document.querySelector("#ask-steward-status");
    if (!button || !status) {
      return;
    }
    button.addEventListener("click", async () => {
      const home = document.querySelector("#steward-link").href;
      // Opened inside the click, so the browser lets it through as the visitor's own act.
      const popup = window.open(StewardAsk.bridgeUrl(home), "_blank", "popup,width=700,height=650");
      if (!popup) {
        status.textContent = "The browser blocked Pocket Steward's window. Allow popups for this page, then press the button again.";
        return;
      }
      button.disabled = true;
      status.textContent = "Waiting for you in Pocket Steward's window…";
      try {
        const answer = await StewardAsk.ask(popup, home);
        popup.close();
        const out = StewardAsk.read(answer);
        if (out.ok) {
          this.findDishes(out.diets, out.avoidAllergens);
        }
        status.textContent = out.message;
      } catch (error) {
        status.textContent = `Pocket Steward was not asked: ${error.message}`;
      } finally {
        button.disabled = false;
      }
    });
  }
}

export class App {
  static page = new Page();
}

if (typeof document !== "undefined" && document.querySelector("#filter-form")) {
  App.page.mount();
}
