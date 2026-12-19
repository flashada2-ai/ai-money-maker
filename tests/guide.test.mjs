// Checks the guide's own rules through its website actions and its page controls.
// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

const BASE = "http://localhost:8080";
globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;
const { registerActions } = await import("../site-actions.js");
const { registerActions: registerBridge } = await import("../bridge/bridge-actions.js");
const { App } = await import("../script.js");
const { GuideData } = await import("../data.js");
App.fixedNow = "2026-12-20T05:30:00.000Z";

/**
 * Runs the site's actions as the runtime would, with every confirmation approved.
 */
class Guide {
  static registry = null;
  static SCOPE = { base: BASE, network: "thai_street_food_guide" };

  static async setup() {
    if (!Guide.registry) {
      Guide.registry = new ActionRegistry();
      await registerActions({ register: Guide.registry.register.bind(Guide.registry, Guide.SCOPE) });
    }
    return Guide.registry;
  }

  static async run(name, args = {}) {
    const registry = await Guide.setup();
    const ref = registry.catalog(Guide.SCOPE).find((item) => item.name === name).ref;
    const plan = registry.prepare({ kind: "action", action: ref, arguments: args });
    const receipts = await registry.execute(plan, async () => true, "guide-test");
    return receipts[0].result;
  }

  static async state() {
    return Guide.run("get_food_guide_state");
  }

  static async emptyCard() {
    App.page.clearCard();
    return Guide.state();
  }
}

test("the state lists every dish with valid allergens, spice and vegetarian values", async () => {
  const state = await Guide.state();
  assert.equal(state.dishes.length, GuideData.DISHES.length);
  const allergens = new Set(GuideData.ALLERGENS.map((item) => item.id));
  const categories = new Set(GuideData.CATEGORIES.map((item) => item.id));
  const ids = new Set();
  for (const dish of state.dishes) {
    assert.ok(!ids.has(dish.id), `${dish.id} is listed twice`);
    ids.add(dish.id);
    assert.ok(categories.has(dish.category), dish.id);
    assert.ok([0, 1, 2, 3].includes(dish.spiceLevel), dish.id);
    assert.ok(["yes", "on_request", "no"].includes(dish.vegetarian), dish.id);
    for (const id of [...dish.allergens, ...dish.mayContain]) {
      assert.ok(allergens.has(id), `${dish.id}: ${id}`);
    }
    assert.ok(/[\u0E00-\u0E7F]/.test(dish.nameTh), `${dish.id} has no Thai name`);
  }
  assert.ok(state.about.warning.includes("Recipes vary"));
  assert.ok(state.about.notCovered.includes("prices"));
});

test("find_dishes applies each filter, and leaves out may-contain allergens too", async () => {
  const noPeanut = await Guide.run("find_dishes", { excludeAllergens: ["peanut"] });
  assert.ok(noPeanut.ok);
  const ids = noPeanut.dishes.map((dish) => dish.id);
  for (const id of ["pad_thai", "som_tam", "massaman"]) {
    assert.ok(!ids.includes(id), id);
  }
  assert.ok(ids.includes("khao_man_gai"));
  // pad_see_ew may contain shellfish (oyster sauce), so a shellfish filter leaves it out.
  const noShellfish = await Guide.run("find_dishes", { excludeAllergens: ["shellfish"] });
  assert.ok(!noShellfish.dishes.some((dish) => dish.id === "pad_see_ew"));
  assert.ok(noShellfish.dishes.every((dish) => !dish.allergens.includes("shellfish") && !dish.mayContain.includes("shellfish")));
  const vegetarian = await Guide.run("find_dishes", { vegetarian: "yes" });
  assert.deepEqual(vegetarian.dishes.map((dish) => dish.id).sort(), ["cha_yen", "kanom_krok", "mango_sticky_rice", "roti"]);
  const onRequest = await Guide.run("find_dishes", { vegetarian: "yes_or_on_request" });
  assert.ok(onRequest.dishes.some((dish) => dish.id === "pad_thai"));
  assert.ok(!onRequest.dishes.some((dish) => dish.vegetarian === "no"));
  const mild = await Guide.run("find_dishes", { maxSpice: 1 });
  assert.ok(mild.dishes.every((dish) => dish.spiceLevel <= 1));
  assert.ok(mild.dishes.some((dish) => dish.spiceLevel === 1));
  const zero = await Guide.run("find_dishes", { maxSpice: 0, category: "noodles" });
  assert.deepEqual(zero.dishes.map((dish) => dish.id).sort(), ["clear_noodle_soup", "pad_see_ew", "pad_thai"]);
  const all = await Guide.run("find_dishes", {});
  assert.equal(all.count, GuideData.DISHES.length);
  const none = await Guide.run("find_dishes", { excludeAllergens: GuideData.ALLERGENS.map((item) => item.id) });
  assert.deepEqual(none.dishes.map((dish) => dish.id).sort(), ["kanom_krok"]);
  await assert.rejects(Guide.run("find_dishes", { excludeAllergens: ["gluten"] }), /Invalid arguments/);
  await assert.rejects(Guide.run("find_dishes", { maxSpice: 4 }), /Invalid arguments/);
  assert.equal(App.filterDishes({ excludeAllergens: ["peanut", "peanut"] }).ok, true);
  assert.equal(App.filterDishes({ maxSpice: 1.5 }).ok, false);
});

test("add_to_order_card adds, merges and refuses limits without changing the card", async () => {
  let state = await Guide.emptyCard();
  const start = state.orderCard.version;
  let result = await Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 2, spice: "mild", requests: ["no_peanut"] });
  assert.ok(result.ok);
  assert.equal(result.orderCard.version, start + 1);
  result = await Guide.run("add_to_order_card", { dishId: "cha_yen", quantity: 1, requests: ["less_sweet"] });
  result = await Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 3 });
  const line = result.orderCard.lines.find((item) => item.dishId === "pad_thai");
  // Adding again keeps the spice and requests it had.
  assert.deepEqual([line.quantity, line.spice, line.requests], [5, "mild", ["no_peanut"]]);
  assert.equal(result.orderCard.thaiText, [
    "ขอสั่งอาหารตามนี้",
    "ทานที่ร้าน",
    "1. ผัดไทย × 5 ที่ — เผ็ดน้อย, ไม่ใส่ถั่วลิสง",
    "2. ชาเย็น × 1 ที่ — หวานน้อย",
    "ขอบคุณ",
  ].join("\n"));
  assert.equal(result.orderCard.englishText.split("\n")[2], "1. Pad Thai × 5 — A little spicy, No peanuts");
  state = await Guide.state();
  // The maximum is accepted, one more is refused, and the card stays as it was.
  const top = App.page.addToCard("pad_thai", App.MAX_QUANTITY - 5);
  assert.ok(top.ok);
  state = await Guide.state();
  const over = await Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 1 });
  assert.equal(over.ok, false);
  assert.match(over.reason, /at most 20 servings/);
  assert.deepEqual(await Guide.state(), state);
  await assert.rejects(Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 0 }), /Invalid arguments/);
  await assert.rejects(Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 1, requests: ["no_onion"] }), /Invalid arguments/);
  const twice = await Guide.run("add_to_order_card", { dishId: "jok", quantity: 1, requests: ["no_msg", "no_msg"] });
  assert.equal(twice.ok, false);
  assert.deepEqual(await Guide.state(), state);
});

test("an order card holds at most MAX_LINES dishes", async () => {
  await Guide.emptyCard();
  const ids = GuideData.DISHES.map((dish) => dish.id);
  for (const id of ids.slice(0, App.MAX_LINES)) {
    assert.ok((await Guide.run("add_to_order_card", { dishId: id, quantity: 1 })).ok);
  }
  const before = await Guide.state();
  const result = await Guide.run("add_to_order_card", { dishId: ids[App.MAX_LINES], quantity: 1 });
  assert.equal(result.ok, false);
  assert.deepEqual(await Guide.state(), before);
});

test("update_order_card_line changes only what it is given, and quantity 0 removes", async () => {
  await Guide.emptyCard();
  await Guide.run("add_to_order_card", { dishId: "som_tam", quantity: 1, spice: "hot", requests: ["no_shrimp"] });
  await Guide.run("add_to_order_card", { dishId: "gai_yang", quantity: 2 });
  let result = await Guide.run("update_order_card_line", { dishId: "som_tam", spice: "none" });
  let line = result.orderCard.lines[0];
  assert.deepEqual([line.quantity, line.spice, line.requests], [1, "none", ["no_shrimp"]]);
  result = await Guide.run("update_order_card_line", { dishId: "som_tam", quantity: 3, requests: ["no_peanut", "no_fish_sauce"] });
  line = result.orderCard.lines[0];
  assert.deepEqual([line.quantity, line.spice, line.requests], [3, "none", ["no_peanut", "no_fish_sauce"]]);
  assert.ok(result.orderCard.thaiText.includes("1. ส้มตำไทย × 3 ที่ — ไม่เผ็ด, ไม่ใส่ถั่วลิสง, ไม่ใส่น้ำปลา"));
  result = await Guide.run("update_order_card_line", { dishId: "som_tam", quantity: 0 });
  assert.deepEqual(result.orderCard.lines.map((item) => item.dishId), ["gai_yang"]);
  const before = await Guide.state();
  const missing = await Guide.run("update_order_card_line", { dishId: "som_tam", quantity: 1 });
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /not on the order card/);
  const nothing = await Guide.run("update_order_card_line", { dishId: "gai_yang" });
  assert.equal(nothing.ok, false);
  assert.deepEqual(await Guide.state(), before);
});

test("set_order_card_options sets mode and allergies, and reports conflicts", async () => {
  await Guide.emptyCard();
  await Guide.run("add_to_order_card", { dishId: "pad_thai", quantity: 1 });
  await Guide.run("add_to_order_card", { dishId: "mango_sticky_rice", quantity: 1 });
  const result = await Guide.run("set_order_card_options", { mode: "take_away", allergies: ["peanut", "sesame"] });
  assert.ok(result.ok);
  assert.deepEqual(result.orderCard.allergyConflicts, [
    { dishId: "pad_thai", nameEn: "Pad Thai", allergens: ["peanut"] },
    { dishId: "mango_sticky_rice", nameEn: "Mango sticky rice", allergens: ["sesame"] },
  ]);
  const rows = result.orderCard.thaiText.split("\n");
  assert.equal(rows[1], "ใส่กล่องกลับบ้าน");
  assert.equal(rows.at(-2), "ฉันแพ้อาหาร: ถั่วลิสง, งา กรุณาอย่าใส่ส่วนผสมเหล่านี้");
  assert.ok(document.getElementById("card-warning").textContent.includes("Pad Thai usually contains or may contain Peanuts"));
  assert.equal(App.page.allergyBoxes.peanut.checked, true);
  assert.equal(document.getElementById("card-mode").value, "take_away");
  // Only the mode changes, the allergies stay.
  const mode = await Guide.run("set_order_card_options", { mode: "eat_here" });
  assert.deepEqual(mode.orderCard.allergies, ["peanut", "sesame"]);
  const cleared = await Guide.run("set_order_card_options", { allergies: [] });
  assert.equal(cleared.orderCard.allergyConflicts.length, 0);
  assert.ok(!cleared.orderCard.thaiText.includes("แพ้"));
  const before = await Guide.state();
  assert.equal((await Guide.run("set_order_card_options", {})).ok, false);
  assert.equal((await Guide.run("set_order_card_options", { allergies: ["egg", "egg"] })).ok, false);
  assert.deepEqual(await Guide.state(), before);
});

test("finalize refuses an empty card or a stale version, and locks a saved card", async () => {
  let state = await Guide.emptyCard();
  let result = await Guide.run("finalize_order_card", { expectedVersion: state.orderCard.version });
  assert.equal(result.ok, false);
  assert.match(result.reason, /empty/);
  assert.deepEqual(await Guide.state(), state);
  await Guide.run("add_to_order_card", { dishId: "roti", quantity: 2 });
  state = await Guide.state();
  result = await Guide.run("finalize_order_card", { expectedVersion: state.orderCard.version - 1 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /changed/);
  assert.deepEqual(await Guide.state(), state);
  result = await Guide.run("finalize_order_card", { expectedVersion: state.orderCard.version });
  assert.ok(result.ok);
  assert.match(result.note, /Nothing was sent/);
  const after = await Guide.state();
  assert.equal(after.savedCards[0].number, result.savedCard.number);
  assert.ok(after.savedCards[0].thaiText.includes("โรตีกล้วย × 2 ที่"));
  // The saved card does not change when the order card changes.
  await Guide.run("add_to_order_card", { dishId: "cha_yen", quantity: 1 });
  assert.deepEqual((await Guide.state()).savedCards[0], after.savedCards[0]);
  assert.equal(document.getElementById("saved-empty").hidden, true);
});

test("the page's own buttons use the same rules", async () => {
  await Guide.emptyCard();
  App.page.addToCard("khao_pad", 1);
  const plus = document.getElementById("card-lines").children[0].querySelectorAll("button")[1];
  plus.dispatch("click");
  assert.equal((await Guide.state()).orderCard.lines[0].quantity, 2);
  const minus = document.getElementById("card-lines").children[0].querySelectorAll("button")[0];
  minus.dispatch("click");
  const again = document.getElementById("card-lines").children[0].querySelectorAll("button")[0];
  again.dispatch("click");
  assert.deepEqual((await Guide.state()).orderCard.lines, []);
  assert.equal(document.getElementById("card-empty").hidden, false);
  // A filter on the page narrows the dish list the same way find_dishes does.
  document.getElementById("filter-vegetarian").value = "yes";
  document.getElementById("filter-vegetarian").dispatch("change");
  assert.equal(document.getElementById("dish-count").textContent, `4 of ${GuideData.DISHES.length} dishes`);
  document.getElementById("filter-vegetarian").value = "any";
  document.getElementById("filter-vegetarian").dispatch("change");
  document.getElementById("saved-delete").dispatch("click");
  assert.deepEqual((await Guide.state()).savedCards, []);
});

test("the bridge shares only the public dish reads, with no order card", async () => {
  const defined = [];
  await registerBridge({ register: (definition) => defined.push(definition) });
  assert.deepEqual(defined.map((item) => item.name).sort(), ["find_dishes", "get_food_guide_state"]);
  for (const item of defined) {
    assert.equal(item.effect, "read");
    assert.equal(item.availability, "bridge");
  }
  const state = defined.find((item) => item.name === "get_food_guide_state").execute();
  assert.equal(state.orderCard, null);
  assert.equal(state.dishes.length, GuideData.DISHES.length);
  const found = defined.find((item) => item.name === "find_dishes").execute({ excludeAllergens: ["dairy"] });
  assert.ok(found.ok && !found.dishes.some((dish) => dish.id === "cha_yen"));
  // The bridge's actions register in the runtime's registry too.
  const shared = new ActionRegistry();
  for (const item of defined) {
    shared.register(Guide.SCOPE, item);
  }
});
