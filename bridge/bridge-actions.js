// The reads this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
// Both reads return only the guide's public dish data, which the public page shows to
// everyone, so they are shared with every site. Nothing about one visitor's order card is
// shared.
import { App } from "../script.js";
import { GuideData } from "../data.js";

/**
 * Shares the guide's public reads with the partner sites that call its network.
 */
class BridgeActions {
  /**
   * Every site on the web: these reads return only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.findDishesAction());
  }

  /**
   * Describe the shared read of the guide's dishes.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_food_guide_state",
      description: "Read the guide: every dish with its Thai name, description, ingredients, usual allergens, may-contain allergens, spice level and vegetarian status, and the allergen, spice, request and mode ids. Changes nothing. The order card is on the guide's own page only. Call it before answering about any dish.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * The guide's public data, without any visitor's order card.
   *
   * :return: The guide's data.
   */
  static readState() {
    return {
      about: { ...GuideData.ABOUT },
      categories: GuideData.CATEGORIES.map((item) => ({ ...item })),
      allergens: GuideData.ALLERGENS.map((item) => ({ ...item })),
      spiceChoices: GuideData.SPICE_CHOICES.map((item) => ({ ...item })),
      requests: GuideData.REQUESTS.map((item) => ({ ...item })),
      modes: GuideData.MODES.map((item) => ({ ...item })),
      dishes: GuideData.DISHES.map(App.dishState),
      orderCard: null,
      orderCardNote: "Order cards are built on the Thai Street Food Guide's own page.",
    };
  }

  /**
   * Describe the shared dish filter.
   *
   * :return: The action definition.
   */
  static findDishesAction() {
    return {
      name: "find_dishes",
      description: "List the dishes that fit a diet: leave out dishes that usually contain or may contain given allergens, keep only vegetarian dishes, cap the spice level, or pick one type. Changes nothing. Returns the matching dishes and the guide's warning that recipes vary.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          excludeAllergens: {
            type: "array",
            items: { type: "string", enum: App.allergenIds() },
            description: "Allergen ids to avoid.",
          },
          vegetarian: {
            type: "string",
            enum: ["any", "yes", "yes_or_on_request"],
            description: "yes: usually vegetarian. yes_or_on_request: also dishes many vendors can make without meat, fish sauce or shrimp.",
          },
          maxSpice: {
            type: "integer",
            minimum: 0,
            maximum: 3,
            description: "Highest usual spice level: 0 not spicy, 1 mild, 2 medium, 3 very spicy.",
          },
          category: {
            type: "string",
            enum: ["any", ...App.categoryIds()],
            description: "One type of dish, or any.",
          },
        },
      },
      execute: App.filterDishes,
    };
  }
}

export const registerActions = BridgeActions.registerActions;
