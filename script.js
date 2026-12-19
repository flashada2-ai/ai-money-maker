// The Thai Street Food Guide page. The page's own buttons and the assistant's actions call
// the same methods on App.page, so both follow one set of rules.
import { GuideData } from "./data.js";

/**
 * The guide page: the dish list with its filters, the order card and the saved cards.
 *
 * One instance, App.page, exists per page. Each operation checks its whole input first
 * and returns {ok: false, reason, field} without changing anything when it refuses.
 */
export class App {
  static MAX_LINES = 12;
  static MAX_QUANTITY = 20;
  static MAX_SAVED = 20;
  static STORAGE_KEY = "thai-street-food-guide.saved-cards.v1";

  /**
   * The page instance, set when the page loads.
   */
  static page = null;

  /**
   * A fixed time for tests. Null means the real clock.
   */
  static fixedNow = null;

  /**
   * Return the current time.
   *
   * :return: A Date.
   */
  static now() {
    return App.fixedNow ? new Date(App.fixedNow) : new Date();
  }

  /**
   * A refusal result.
   *
   * :param reason: Why the operation changed nothing.
   * :param field: The argument at fault, if any.
   * :return: {ok: false, reason, field}.
   */
  static refusal(reason, field) {
    const result = { ok: false, reason: reason };
    if (field) {
      result.field = field;
    }
    return result;
  }

  /**
   * Find a dish by id.
   *
   * :param id: The dish id.
   * :return: The dish, or undefined.
   */
  static findDish(id) {
    return GuideData.DISHES.find((dish) => dish.id === id);
  }

  /**
   * The ids of every dish, for the actions' enums.
   *
   * :return: A list of ids.
   */
  static dishIds() {
    return GuideData.DISHES.map((dish) => dish.id);
  }

  static allergenIds() {
    return GuideData.ALLERGENS.map((item) => item.id);
  }

  static requestIds() {
    return GuideData.REQUESTS.map((item) => item.id);
  }

  static spiceIds() {
    return GuideData.SPICE_CHOICES.map((item) => item.id);
  }

  static modeIds() {
    return GuideData.MODES.map((item) => item.id);
  }

  static categoryIds() {
    return GuideData.CATEGORIES.map((item) => item.id);
  }

  /**
   * Look up one entry of a list by id.
   *
   * :param list: A GuideData list.
   * :param id: The id.
   * :return: The entry, or undefined.
   */
  static entry(list, id) {
    return list.find((item) => item.id === id);
  }

  /**
   * A dish as plain JSON data, with readable allergen and spice labels.
   *
   * :param dish: A dish from GuideData.
   * :return: A copy for the state reader.
   */
  static dishState(dish) {
    return {
      id: dish.id,
      nameEn: dish.nameEn,
      nameTh: dish.nameTh,
      romanized: dish.romanized,
      category: dish.category,
      description: dish.description,
      ingredients: [...dish.ingredients],
      allergens: [...dish.allergens],
      mayContain: [...dish.mayContain],
      spiceLevel: dish.spice,
      spiceLabel: GuideData.SPICE_LEVELS[dish.spice].label,
      vegetarian: dish.vegetarian,
      note: dish.note,
    };
  }

  /**
   * Filter the dishes. The page's filter form and the find_dishes action both use it.
   *
   * :param filters: excludeAllergens (ids), vegetarian ("any", "yes", "yes_or_on_request"),
   *   maxSpice (0 to 3) and category (an id or "any").
   * :return: {ok: true, count, filters, dishes} or a refusal.
   */
  static filterDishes(filters = {}) {
    const exclude = filters.excludeAllergens || [];
    const vegetarian = filters.vegetarian || "any";
    const maxSpice = filters.maxSpice === undefined || filters.maxSpice === null ? 3 : filters.maxSpice;
    const category = filters.category || "any";
    for (const id of exclude) {
      if (!App.allergenIds().includes(id)) {
        return App.refusal(`Unknown allergen "${id}".`, "excludeAllergens");
      }
    }
    if (!["any", "yes", "yes_or_on_request"].includes(vegetarian)) {
      return App.refusal("vegetarian must be any, yes or yes_or_on_request.", "vegetarian");
    }
    if (!Number.isInteger(maxSpice) || maxSpice < 0 || maxSpice > 3) {
      return App.refusal("maxSpice must be a whole number from 0 to 3.", "maxSpice");
    }
    if (category !== "any" && !App.categoryIds().includes(category)) {
      return App.refusal(`Unknown category "${category}".`, "category");
    }
    const dishes = GuideData.DISHES.filter((dish) => {
      const all = [...dish.allergens, ...dish.mayContain];
      if (exclude.some((id) => all.includes(id))) {
        return false;
      }
      if (vegetarian === "yes" && dish.vegetarian !== "yes") {
        return false;
      }
      if (vegetarian === "yes_or_on_request" && dish.vegetarian === "no") {
        return false;
      }
      if (dish.spice > maxSpice) {
        return false;
      }
      return category === "any" || dish.category === category;
    });
    return {
      ok: true,
      count: dishes.length,
      filters: { excludeAllergens: [...exclude], vegetarian: vegetarian, maxSpice: maxSpice, category: category },
      excludesMayContain: exclude.length > 0,
      warning: GuideData.ABOUT.warning,
      dishes: dishes.map(App.dishState),
    };
  }

  /**
   * Check a list of request ids.
   *
   * :param requests: The ids.
   * :return: A refusal, or null when all are known and none repeats.
   */
  static checkRequests(requests) {
    if (!Array.isArray(requests)) {
      return App.refusal("requests must be a list.", "requests");
    }
    for (const id of requests) {
      if (!App.requestIds().includes(id)) {
        return App.refusal(`Unknown request "${id}".`, "requests");
      }
    }
    if (new Set(requests).size !== requests.length) {
      return App.refusal("A request is listed twice.", "requests");
    }
    return null;
  }

  /**
   * The Thai text of one order card line.
   *
   * :param line: A line with dishId, quantity, spice and requests.
   * :param index: Its position, from 0.
   * :return: One line of Thai text.
   */
  static thaiLine(line, index) {
    const dish = App.findDish(line.dishId);
    const parts = [];
    const spice = App.entry(GuideData.SPICE_CHOICES, line.spice);
    if (spice && spice.thai) {
      parts.push(spice.thai);
    }
    for (const id of line.requests) {
      parts.push(App.entry(GuideData.REQUESTS, id).thai);
    }
    const extra = parts.length ? ` — ${parts.join(", ")}` : "";
    return `${index + 1}. ${dish.nameTh} × ${line.quantity} ที่${extra}`;
  }

  /**
   * The English text of one order card line.
   *
   * :param line: A line with dishId, quantity, spice and requests.
   * :param index: Its position, from 0.
   * :return: One line of English text.
   */
  static englishLine(line, index) {
    const dish = App.findDish(line.dishId);
    const parts = [];
    if (line.spice !== "default") {
      parts.push(App.entry(GuideData.SPICE_CHOICES, line.spice).label);
    }
    for (const id of line.requests) {
      parts.push(App.entry(GuideData.REQUESTS, id).label);
    }
    const extra = parts.length ? ` — ${parts.join(", ")}` : "";
    return `${index + 1}. ${dish.nameEn} × ${line.quantity}${extra}`;
  }

  /**
   * The full Thai text a visitor shows the vendor.
   *
   * :param card: A card with mode, allergies and lines.
   * :return: The text, one item per line.
   */
  static thaiText(card) {
    if (!card.lines.length) {
      return "";
    }
    const rows = ["ขอสั่งอาหารตามนี้", App.entry(GuideData.MODES, card.mode).thai];
    card.lines.forEach((line, index) => rows.push(App.thaiLine(line, index)));
    if (card.allergies.length) {
      const names = card.allergies.map((id) => App.entry(GuideData.ALLERGENS, id).thai);
      rows.push(`ฉันแพ้อาหาร: ${names.join(", ")} กรุณาอย่าใส่ส่วนผสมเหล่านี้`);
    }
    rows.push("ขอบคุณ");
    return rows.join("\n");
  }

  /**
   * The same card in English, so the visitor knows what the Thai says.
   *
   * :param card: A card with mode, allergies and lines.
   * :return: The text, one item per line.
   */
  static englishText(card) {
    if (!card.lines.length) {
      return "";
    }
    const rows = ["I would like to order:", App.entry(GuideData.MODES, card.mode).label];
    card.lines.forEach((line, index) => rows.push(App.englishLine(line, index)));
    if (card.allergies.length) {
      const names = card.allergies.map((id) => App.entry(GuideData.ALLERGENS, id).label);
      rows.push(`I am allergic to: ${names.join(", ")}. Please leave these out.`);
    }
    rows.push("Thank you");
    return rows.join("\n");
  }

  /**
   * Allergens the card's dishes usually contain or may contain, among those the visitor
   * said they are allergic to.
   *
   * :param card: A card with allergies and lines.
   * :return: A list of {dishId, nameEn, allergens} for each dish with a conflict.
   */
  static conflicts(card) {
    const found = [];
    for (const line of card.lines) {
      const dish = App.findDish(line.dishId);
      const all = [...dish.allergens, ...dish.mayContain];
      const hits = card.allergies.filter((id) => all.includes(id));
      if (hits.length) {
        found.push({ dishId: dish.id, nameEn: dish.nameEn, allergens: hits });
      }
    }
    return found;
  }

  constructor() {
    this.card = { version: 0, mode: "eat_here", allergies: [], lines: [] };
    this.saved = App.loadSaved();
    this.filters = { excludeAllergens: [], vegetarian: "any", maxSpice: 3, category: "any" };
  }

  /**
   * Read the saved cards from this browser, if it keeps any.
   *
   * :return: A list of saved cards.
   */
  static loadSaved() {
    try {
      if (typeof localStorage === "undefined") {
        return [];
      }
      const data = JSON.parse(localStorage.getItem(App.STORAGE_KEY) || "[]");
      return Array.isArray(data) ? data.slice(0, App.MAX_SAVED) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Keep the saved cards in this browser, if it can.
   */
  storeSaved() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(App.STORAGE_KEY, JSON.stringify(this.saved));
      }
    } catch (error) {
      // Private windows can refuse storage. The cards stay on the page until it closes.
    }
  }

  /**
   * The current order card as plain JSON data.
   *
   * :return: The card with its version, texts and allergy conflicts.
   */
  cardState() {
    const card = this.card;
    return {
      version: card.version,
      mode: card.mode,
      allergies: [...card.allergies],
      lines: card.lines.map((line) => ({
        dishId: line.dishId,
        nameEn: App.findDish(line.dishId).nameEn,
        nameTh: App.findDish(line.dishId).nameTh,
        quantity: line.quantity,
        spice: line.spice,
        requests: [...line.requests],
      })),
      allergyConflicts: App.conflicts(card),
      thaiText: App.thaiText(card),
      englishText: App.englishText(card),
    };
  }

  /**
   * Everything the page shows, as plain JSON data.
   *
   * :return: The guide's data, the order card and the saved cards.
   */
  getState() {
    return {
      about: { ...GuideData.ABOUT },
      categories: GuideData.CATEGORIES.map((item) => ({ ...item })),
      allergens: GuideData.ALLERGENS.map((item) => ({ ...item })),
      spiceChoices: GuideData.SPICE_CHOICES.map((item) => ({ ...item })),
      requests: GuideData.REQUESTS.map((item) => ({ ...item })),
      modes: GuideData.MODES.map((item) => ({ ...item })),
      dishes: GuideData.DISHES.map(App.dishState),
      orderCard: this.cardState(),
      savedCards: this.saved.map((card) => JSON.parse(JSON.stringify(card))),
    };
  }

  /**
   * Record a change to the card and show it.
   *
   * :return: {ok: true, orderCard}.
   */
  changed() {
    this.card.version += 1;
    this.renderCard();
    return { ok: true, orderCard: this.cardState() };
  }

  /**
   * Add a dish to the order card, or add to its quantity when it is already there.
   *
   * :param dishId: The dish id.
   * :param quantity: How many to add.
   * :param spice: A spice choice id, or undefined to keep the line's.
   * :param requests: Request ids, or undefined to keep the line's.
   * :return: {ok: true, orderCard} or a refusal.
   */
  addToCard(dishId, quantity = 1, spice, requests) {
    if (!App.findDish(dishId)) {
      return App.refusal(`Unknown dish "${dishId}".`, "dishId");
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > App.MAX_QUANTITY) {
      return App.refusal(`quantity must be a whole number from 1 to ${App.MAX_QUANTITY}.`, "quantity");
    }
    if (spice !== undefined && !App.spiceIds().includes(spice)) {
      return App.refusal(`Unknown spice choice "${spice}".`, "spice");
    }
    if (requests !== undefined) {
      const bad = App.checkRequests(requests);
      if (bad) {
        return bad;
      }
    }
    const line = this.card.lines.find((item) => item.dishId === dishId);
    if (line) {
      if (line.quantity + quantity > App.MAX_QUANTITY) {
        return App.refusal(`One dish can have at most ${App.MAX_QUANTITY} servings on a card.`, "quantity");
      }
      line.quantity += quantity;
      if (spice !== undefined) {
        line.spice = spice;
      }
      if (requests !== undefined) {
        line.requests = [...requests];
      }
      return this.changed();
    }
    if (this.card.lines.length >= App.MAX_LINES) {
      return App.refusal(`An order card holds at most ${App.MAX_LINES} dishes.`, "dishId");
    }
    this.card.lines.push({
      dishId: dishId,
      quantity: quantity,
      spice: spice === undefined ? "default" : spice,
      requests: requests === undefined ? [] : [...requests],
    });
    return this.changed();
  }

  /**
   * Change one line of the order card. Quantity 0 removes it.
   *
   * :param dishId: The dish id of a line on the card.
   * :param changes: quantity, spice and requests; each may be left out.
   * :return: {ok: true, orderCard} or a refusal.
   */
  updateLine(dishId, changes = {}) {
    const line = this.card.lines.find((item) => item.dishId === dishId);
    if (!line) {
      return App.refusal(`"${dishId}" is not on the order card.`, "dishId");
    }
    const { quantity, spice, requests } = changes;
    if (quantity === undefined && spice === undefined && requests === undefined) {
      return App.refusal("Give a quantity, spice or requests to change.", "quantity");
    }
    if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0 || quantity > App.MAX_QUANTITY)) {
      return App.refusal(`quantity must be a whole number from 0 to ${App.MAX_QUANTITY}.`, "quantity");
    }
    if (spice !== undefined && !App.spiceIds().includes(spice)) {
      return App.refusal(`Unknown spice choice "${spice}".`, "spice");
    }
    if (requests !== undefined) {
      const bad = App.checkRequests(requests);
      if (bad) {
        return bad;
      }
    }
    if (quantity === 0) {
      this.card.lines = this.card.lines.filter((item) => item !== line);
      return this.changed();
    }
    if (quantity !== undefined) {
      line.quantity = quantity;
    }
    if (spice !== undefined) {
      line.spice = spice;
    }
    if (requests !== undefined) {
      line.requests = [...requests];
    }
    return this.changed();
  }

  /**
   * Set how the visitor will eat and the allergies the card states.
   *
   * :param options: mode and allergies; each may be left out.
   * :return: {ok: true, orderCard} or a refusal.
   */
  setCardOptions(options = {}) {
    const { mode, allergies } = options;
    if (mode === undefined && allergies === undefined) {
      return App.refusal("Give a mode or allergies to change.", "mode");
    }
    if (mode !== undefined && !App.modeIds().includes(mode)) {
      return App.refusal(`Unknown mode "${mode}".`, "mode");
    }
    if (allergies !== undefined) {
      if (!Array.isArray(allergies)) {
        return App.refusal("allergies must be a list.", "allergies");
      }
      for (const id of allergies) {
        if (!App.allergenIds().includes(id)) {
          return App.refusal(`Unknown allergen "${id}".`, "allergies");
        }
      }
      if (new Set(allergies).size !== allergies.length) {
        return App.refusal("An allergen is listed twice.", "allergies");
      }
    }
    if (mode !== undefined) {
      this.card.mode = mode;
    }
    if (allergies !== undefined) {
      this.card.allergies = [...allergies];
    }
    return this.changed();
  }

  /**
   * Empty the order card. Saved cards stay.
   *
   * :return: {ok: true, orderCard}.
   */
  clearCard() {
    this.card.lines = [];
    this.card.allergies = [];
    this.card.mode = "eat_here";
    return this.changed();
  }

  /**
   * Check that the order card can be finalized, without changing anything.
   *
   * :param expectedVersion: The card version the visitor saw.
   * :return: {ok: true, number, thaiText, englishText, lines, allergyConflicts} or a refusal.
   */
  checkFinalize(expectedVersion) {
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.card.version) {
      return App.refusal(`The order card changed. Its version is now ${this.card.version}: read it again and check it with the visitor.`, "expectedVersion");
    }
    if (!this.card.lines.length) {
      return App.refusal("The order card is empty. Add a dish first.", "expectedVersion");
    }
    if (this.saved.length >= App.MAX_SAVED) {
      return App.refusal(`This browser already keeps ${App.MAX_SAVED} saved cards. Delete the saved cards on the page first.`, "expectedVersion");
    }
    const state = this.cardState();
    return {
      ok: true,
      number: this.nextNumber(),
      lines: state.lines,
      allergyConflicts: state.allergyConflicts,
      thaiText: state.thaiText,
      englishText: state.englishText,
    };
  }

  /**
   * The next saved card number.
   *
   * :return: One more than the highest number saved.
   */
  nextNumber() {
    return this.saved.reduce((high, card) => Math.max(high, card.number), 0) + 1;
  }

  /**
   * Finalize the order card: it becomes a numbered saved card that cannot be edited, and
   * the order card starts empty. Nothing is sent to any vendor.
   *
   * :param expectedVersion: The card version the visitor saw.
   * :return: {ok: true, savedCard} or a refusal.
   */
  finalizeCard(expectedVersion) {
    const check = this.checkFinalize(expectedVersion);
    if (!check.ok) {
      return check;
    }
    const savedCard = {
      number: check.number,
      savedAt: App.now().toISOString(),
      mode: this.card.mode,
      allergies: [...this.card.allergies],
      lines: check.lines,
      thaiText: check.thaiText,
      englishText: check.englishText,
    };
    this.saved.unshift(savedCard);
    this.storeSaved();
    this.card = { version: this.card.version + 1, mode: "eat_here", allergies: [], lines: [] };
    this.renderCard();
    this.renderSaved();
    return { ok: true, savedCard: JSON.parse(JSON.stringify(savedCard)), note: "Saved in this browser only. Nothing was sent to a vendor." };
  }

  /**
   * Delete every saved card from this browser.
   *
   * :return: {ok: true, deleted}.
   */
  deleteSaved() {
    const deleted = this.saved.length;
    this.saved = [];
    this.storeSaved();
    this.renderSaved();
    return { ok: true, deleted: deleted };
  }

  // ---- Page rendering and the page's own controls ----

  /**
   * Make an element with text and a class.
   *
   * :param tag: The tag name.
   * :param text: Its text, if any.
   * :param className: Its class, if any.
   * :return: The element.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Make a button.
   *
   * :param text: Its text.
   * :param label: Its accessible name.
   * :param handler: The click handler.
   * :return: The button.
   */
  static button(text, label, handler) {
    const node = App.element("button", text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  /**
   * Fill the filter controls and the dish list, and connect the page's buttons.
   */
  start() {
    this.dishList = document.getElementById("dish-list");
    this.dishCount = document.getElementById("dish-count");
    this.filterCategory = document.getElementById("filter-category");
    this.filterVegetarian = document.getElementById("filter-vegetarian");
    this.filterSpice = document.getElementById("filter-spice");
    this.filterAllergens = document.getElementById("filter-allergens");
    this.cardLines = document.getElementById("card-lines");
    this.cardEmpty = document.getElementById("card-empty");
    this.cardMode = document.getElementById("card-mode");
    this.cardAllergies = document.getElementById("card-allergies");
    this.cardThai = document.getElementById("card-thai");
    this.cardEnglish = document.getElementById("card-english");
    this.cardWarning = document.getElementById("card-warning");
    this.cardMessage = document.getElementById("card-message");
    this.savedList = document.getElementById("saved-list");
    this.savedEmpty = document.getElementById("saved-empty");
    this.showDialog = document.getElementById("show-card");
    this.showText = document.getElementById("show-card-text");
    for (const item of GuideData.CATEGORIES) {
      const option = App.element("option", item.label);
      option.value = item.id;
      this.filterCategory.append(option);
    }
    for (const item of GuideData.MODES) {
      const option = App.element("option", `${item.label} · ${item.thai}`);
      option.value = item.id;
      this.cardMode.append(option);
    }
    this.allergenBoxes = App.checkboxes(this.filterAllergens, "filter-allergen", this.onFilter.bind(this));
    this.allergyBoxes = App.checkboxes(this.cardAllergies, "card-allergy", this.onAllergies.bind(this));
    this.filterCategory.addEventListener("change", this.onFilter.bind(this));
    this.filterVegetarian.addEventListener("change", this.onFilter.bind(this));
    this.filterSpice.addEventListener("change", this.onFilter.bind(this));
    this.cardMode.addEventListener("change", this.onMode.bind(this));
    document.getElementById("card-finalize").addEventListener("click", this.onFinalize.bind(this));
    document.getElementById("card-clear").addEventListener("click", this.onClear.bind(this));
    document.getElementById("saved-delete").addEventListener("click", this.onDeleteSaved.bind(this));
    document.getElementById("show-card-close").addEventListener("click", this.closeShow.bind(this));
    this.renderDishes();
    this.renderCard();
    this.renderSaved();
  }

  /**
   * Add one labelled checkbox per allergen to a fieldset.
   *
   * :param holder: The fieldset.
   * :param prefix: The id prefix.
   * :param handler: The change handler.
   * :return: The checkboxes, by allergen id.
   */
  static checkboxes(holder, prefix, handler) {
    const boxes = {};
    for (const item of GuideData.ALLERGENS) {
      const label = App.element("label", null, "check");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.id = `${prefix}-${item.id}`;
      box.value = item.id;
      box.addEventListener("change", handler);
      label.append(box, App.element("span", item.label));
      holder.append(label);
      boxes[item.id] = box;
    }
    return boxes;
  }

  /**
   * The ids of the checked boxes.
   *
   * :param boxes: Checkboxes by allergen id.
   * :return: A list of allergen ids.
   */
  static checked(boxes) {
    return Object.keys(boxes).filter((id) => boxes[id].checked);
  }

  onFilter() {
    this.filters = {
      excludeAllergens: App.checked(this.allergenBoxes),
      vegetarian: this.filterVegetarian.value,
      maxSpice: Number(this.filterSpice.value),
      category: this.filterCategory.value,
    };
    this.renderDishes();
  }

  onMode() {
    this.report(this.setCardOptions({ mode: this.cardMode.value }));
  }

  onAllergies() {
    this.report(this.setCardOptions({ allergies: App.checked(this.allergyBoxes) }));
  }

  onClear() {
    this.report(this.clearCard());
  }

  onFinalize() {
    const result = this.finalizeCard(this.card.version);
    this.report(result, result.ok ? `Saved as card ${result.savedCard.number}.` : "");
    if (result.ok) {
      this.showCard(this.saved[0]);
    }
  }

  onDeleteSaved() {
    this.deleteSaved();
  }

  /**
   * Show the result of a page control in the card's message line.
   *
   * :param result: An operation's result.
   * :param success: The text to show when it worked.
   */
  report(result, success = "") {
    this.cardMessage.textContent = result.ok ? success : result.reason;
  }

  /**
   * Show the dishes that match the page's filters.
   */
  renderDishes() {
    const result = App.filterDishes(this.filters);
    const dishes = result.ok ? result.dishes : [];
    this.dishCount.textContent = `${dishes.length} of ${GuideData.DISHES.length} dishes`;
    const nodes = dishes.map((dish) => this.dishNode(dish));
    if (!nodes.length) {
      nodes.push(App.element("p", "No dish matches these filters.", "muted"));
    }
    this.dishList.replaceChildren(...nodes);
  }

  /**
   * One dish card.
   *
   * :param dish: A dish from dishState().
   * :return: The element.
   */
  dishNode(dish) {
    const node = App.element("article", null, "dish");
    const title = App.element("h3", dish.nameEn);
    title.append(App.element("span", ` ${dish.nameTh}`, "thai"));
    const meta = App.element("p", `${dish.romanized} · ${dish.spiceLabel} · ${App.vegetarianLabel(dish.vegetarian)}`, "meta");
    const tags = App.element("p", null, "tags");
    for (const id of dish.allergens) {
      tags.append(App.element("span", App.entry(GuideData.ALLERGENS, id).label.split(" (")[0], "tag"));
    }
    for (const id of dish.mayContain) {
      tags.append(App.element("span", `may: ${App.entry(GuideData.ALLERGENS, id).label.split(" (")[0]}`, "tag maybe"));
    }
    if (!dish.allergens.length && !dish.mayContain.length) {
      tags.append(App.element("span", "None of the tracked allergens, usually", "tag none"));
    }
    node.append(title, meta, App.element("p", dish.description), tags);
    if (dish.note) {
      node.append(App.element("p", dish.note, "note"));
    }
    node.append(App.button("Add to order card", `Add ${dish.nameEn} to the order card`, this.onAdd.bind(this, dish.id)));
    return node;
  }

  /**
   * The short readable name of an allergen, such as "Peanuts".
   *
   * :param id: The allergen id.
   * :return: The name.
   */
  static allergenName(id) {
    return App.entry(GuideData.ALLERGENS, id).label.split(" (")[0];
  }

  static vegetarianLabel(value) {
    return { yes: "Vegetarian", on_request: "Vegetarian on request", no: "Not vegetarian" }[value];
  }

  onAdd(dishId) {
    const result = this.addToCard(dishId, 1);
    this.report(result, result.ok ? `Added ${App.findDish(dishId).nameEn}.` : "");
  }

  /**
   * Show the order card: its lines, options, texts and allergy warnings.
   */
  renderCard() {
    if (!this.cardLines) {
      return;
    }
    const state = this.cardState();
    this.cardEmpty.hidden = state.lines.length > 0;
    this.cardLines.replaceChildren(...this.card.lines.map((line) => this.lineNode(line)));
    this.cardMode.value = state.mode;
    for (const id of Object.keys(this.allergyBoxes)) {
      this.allergyBoxes[id].checked = state.allergies.includes(id);
    }
    this.cardThai.textContent = state.thaiText || "Add dishes to see the Thai text.";
    this.cardEnglish.textContent = state.englishText;
    this.cardWarning.textContent = state.allergyConflicts.length
      ? `Check with the vendor: ${state.allergyConflicts.map((item) => `${item.nameEn} usually contains or may contain ${item.allergens.map(App.allergenName).join(", ")}`).join("; ")}.`
      : "";
  }

  /**
   * One line of the order card, with its quantity, spice and request controls.
   *
   * :param line: A card line.
   * :return: The element.
   */
  lineNode(line) {
    const dish = App.findDish(line.dishId);
    const node = App.element("li", null, "line");
    node.append(App.element("strong", `${dish.nameEn} · ${dish.nameTh} × ${line.quantity}`));
    const controls = App.element("div", null, "line-controls");
    controls.append(
      App.button("−", `One less ${dish.nameEn}`, this.onQuantity.bind(this, line.dishId, line.quantity - 1)),
      App.button("+", `One more ${dish.nameEn}`, this.onQuantity.bind(this, line.dishId, line.quantity + 1)),
    );
    const spice = document.createElement("select");
    spice.setAttribute("aria-label", `Spice for ${dish.nameEn}`);
    for (const item of GuideData.SPICE_CHOICES) {
      const option = App.element("option", item.label);
      option.value = item.id;
      spice.append(option);
    }
    spice.value = line.spice;
    spice.addEventListener("change", this.onSpice.bind(this, line.dishId, spice));
    controls.append(spice);
    node.append(controls);
    const requests = App.element("div", null, "requests");
    for (const item of GuideData.REQUESTS) {
      const label = App.element("label", null, "check");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = line.requests.includes(item.id);
      box.addEventListener("change", this.onRequest.bind(this, line.dishId, item.id));
      label.append(box, App.element("span", item.label));
      requests.append(label);
    }
    node.append(requests);
    return node;
  }

  onQuantity(dishId, quantity) {
    this.report(this.updateLine(dishId, { quantity: quantity }));
  }

  onSpice(dishId, select) {
    this.report(this.updateLine(dishId, { spice: select.value }));
  }

  onRequest(dishId, requestId) {
    const line = this.card.lines.find((item) => item.dishId === dishId);
    if (!line) {
      return;
    }
    const requests = line.requests.includes(requestId)
      ? line.requests.filter((id) => id !== requestId)
      : [...line.requests, requestId];
    this.report(this.updateLine(dishId, { requests: requests }));
  }

  /**
   * Show the saved cards.
   */
  renderSaved() {
    if (!this.savedList) {
      return;
    }
    this.savedEmpty.hidden = this.saved.length > 0;
    this.savedList.replaceChildren(...this.saved.map((card) => {
      const node = App.element("li", null, "saved");
      node.append(App.element("strong", `Card ${card.number}`));
      node.append(App.element("pre", card.thaiText, "thai-text"));
      node.append(App.button("Show to vendor", `Show card ${card.number} in large text`, this.showCard.bind(this, card)));
      return node;
    }));
  }

  /**
   * Show a saved card in large text, to hand the phone to the vendor.
   *
   * :param card: A saved card.
   */
  showCard(card) {
    if (!this.showDialog || typeof this.showDialog.showModal !== "function") {
      return;
    }
    this.showText.textContent = card.thaiText;
    this.showDialog.showModal();
  }

  closeShow() {
    if (this.showDialog && typeof this.showDialog.close === "function") {
      this.showDialog.close();
    }
  }
}

// The action bridge imports this module in a frame with no guide page, so start only on
// the page itself.
if (typeof document !== "undefined" && document.getElementById("dish-list")) {
  App.page = new App();
  App.page.start();
}
