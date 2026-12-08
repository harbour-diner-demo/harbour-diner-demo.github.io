// Harbour Diner's menu and its matching rule. Fictional demo data.
// The page, the page's actions and the bridge all use this one class.
export class Menu {
  static DIETS = ["vegetarian", "vegan", "halal", "gluten-free"];
  static ALLERGENS = ["peanuts", "tree nuts", "milk", "egg", "wheat", "soy", "fish", "shellfish", "sesame"];

  static DISHES = [
    { id: "risotto", name: "Mushroom risotto", price: 14, diets: ["vegetarian", "gluten-free", "halal"], allergens: ["milk"] },
    { id: "chowder", name: "Harbour fish chowder", price: 12, diets: ["halal"], allergens: ["fish", "milk", "wheat"] },
    { id: "satay", name: "Peanut satay noodles", price: 13, diets: ["vegetarian", "vegan", "halal"], allergens: ["peanuts", "soy", "wheat"] },
    { id: "prawns", name: "Grilled garlic prawns", price: 17, diets: ["gluten-free", "halal"], allergens: ["shellfish"] },
    { id: "chickpea", name: "Chickpea and spinach stew", price: 11, diets: ["vegetarian", "vegan", "gluten-free", "halal"], allergens: [] },
    { id: "schnitzel", name: "Pork schnitzel", price: 16, diets: [], allergens: ["wheat", "egg"] },
    { id: "salad", name: "Roast beet and walnut salad", price: 10, diets: ["vegetarian", "vegan", "gluten-free", "halal"], allergens: ["tree nuts"] },
    { id: "tart", name: "Lemon tart", price: 7, diets: ["vegetarian", "halal"], allergens: ["wheat", "egg", "milk"] },
  ];

  static FACTS = {
    name: "Harbour Diner",
    currency: "EUR",
    hours: "Tuesday to Sunday, 12:00 to 21:30. Closed on Monday.",
    kitchenNote: "One kitchen prepares every dish, so traces of any allergen are possible. Tell the staff about an allergy when you order.",
    ordering: "Order at the counter. This site takes no orders or bookings.",
    partnerLinks: [{ name: "Pocket Steward", what: "Where a visitor may keep their own diet and allergens", url: "https://pocket-steward.github.io/" }],
  };

  static getState() {
    return { facts: Menu.FACTS, diets: Menu.DIETS, allergens: Menu.ALLERGENS, dishes: Menu.DISHES };
  }

  /**
   * Split the menu into dishes that fit and dishes that do not, with the reason.
   *
   * :param diets: Every listed diet must be on the dish.
   * :param avoidAllergens: None of them may be on the dish.
   * :return: {ok, fits, excluded, kitchenNote}, or {ok: false, reason}.
   */
  static findDishes(diets = [], avoidAllergens = []) {
    const badDiet = diets.find((diet) => !Menu.DIETS.includes(diet));
    if (badDiet) {
      return { ok: false, reason: `The menu is not labelled for "${badDiet}". It is labelled for: ${Menu.DIETS.join(", ")}.`, field: "diets" };
    }
    const badAllergen = avoidAllergens.find((allergen) => !Menu.ALLERGENS.includes(allergen));
    if (badAllergen) {
      return { ok: false, reason: `The menu does not track "${badAllergen}". It tracks: ${Menu.ALLERGENS.join(", ")}.`, field: "avoidAllergens" };
    }
    const fits = [];
    const excluded = [];
    for (const dish of Menu.DISHES) {
      const missing = diets.filter((diet) => !dish.diets.includes(diet));
      const hits = avoidAllergens.filter((allergen) => dish.allergens.includes(allergen));
      if (missing.length === 0 && hits.length === 0) {
        fits.push(dish);
      } else {
        const why = [];
        if (missing.length > 0) {
          why.push(`not ${missing.join(", not ")}`);
        }
        if (hits.length > 0) {
          why.push(`contains ${hits.join(", ")}`);
        }
        excluded.push({ id: dish.id, name: dish.name, why: why.join("; ") });
      }
    }
    return { ok: true, fits: fits, excluded: excluded, kitchenNote: Menu.FACTS.kitchenNote };
  }
}
