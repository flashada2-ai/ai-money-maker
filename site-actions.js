// Registers the Thai Street Food Guide's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Each action wraps a method of App.page, the same method the page's own controls call,
// so the rules live in script.js only.
import { App } from "./script.js";

/**
 * Describes the guide's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.findDishesAction());
    actions.register(SiteActions.addToCardAction());
    actions.register(SiteActions.updateLineAction());
    actions.register(SiteActions.setOptionsAction());
    actions.register(SiteActions.finalizeAction());
  }

  /**
   * The spice choice schema, shared by the card actions.
   *
   * :return: A JSON schema.
   */
  static spiceSchema() {
    return {
      type: "string",
      enum: App.spiceIds(),
      description: "Spice for this dish: default (as the vendor makes it), none, mild, medium or hot.",
    };
  }

  /**
   * The requests schema, shared by the card actions.
   *
   * :return: A JSON schema.
   */
  static requestsSchema() {
    return {
      type: "array",
      items: { type: "string", enum: App.requestIds() },
      maxItems: App.requestIds().length,
      description: "The full list of requests for this dish, replacing any it had. Ids from requests in website_get_food_guide_state.",
    };
  }

  /**
   * Describe the read action that returns the guide's data and the order card.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_food_guide_state",
      description: "Read the guide: every dish with its Thai name, description, ingredients, usual allergens, may-contain allergens, spice level and vegetarian status; the allergen, spice, request and mode ids; the visitor's current order card with its version, Thai text and allergy conflicts; and the saved cards. Call it before answering about any dish or the order card, and again in each turn that needs the card: the visitor can also change it on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the filter read.
   *
   * :return: The action definition.
   */
  static findDishesAction() {
    return {
      name: "find_dishes",
      description: "List the dishes that fit a diet: leave out dishes that usually contain or may contain given allergens, keep only vegetarian dishes, cap the spice level, or pick one type. Use it for questions such as 'what can I eat without peanuts'. Returns the matching dishes and the guide's warning that recipes vary.",
      effect: "read",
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
      execute: SiteActions.findDishes,
    };
  }

  static findDishes(args) {
    return App.filterDishes(args);
  }

  /**
   * Describe the write that adds a dish to the order card.
   *
   * :return: The action definition.
   */
  static addToCardAction() {
    return {
      name: "add_to_order_card",
      description: "Call it only when the visitor asks to add a dish. Adds servings of one dish to the visible order card, or adds to its quantity when it is already there; spice and requests, when given, replace the line's. Returns the updated card with its new version and Thai text, or ok false with a reason. The visitor can undo it on the page. It does not finalize the card or contact any vendor.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["dishId", "quantity"],
        properties: {
          dishId: {
            type: "string",
            enum: App.dishIds(),
            description: "Dish id from website_get_food_guide_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: App.MAX_QUANTITY,
            description: "How many servings to add.",
          },
          spice: SiteActions.spiceSchema(),
          requests: SiteActions.requestsSchema(),
        },
      },
      execute: SiteActions.addToCard,
    };
  }

  static addToCard(args) {
    return App.page.addToCard(args.dishId, args.quantity, args.spice, args.requests);
  }

  /**
   * Describe the write that changes or removes one line.
   *
   * :return: The action definition.
   */
  static updateLineAction() {
    return {
      name: "update_order_card_line",
      description: "Call it only when the visitor asks. Changes the quantity, spice or requests of a dish already on the order card; quantity 0 removes it. Give only what changes. Returns the updated card with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["dishId"],
        properties: {
          dishId: {
            type: "string",
            enum: App.dishIds(),
            description: "Dish id of a line on the order card.",
          },
          quantity: {
            type: "integer",
            minimum: 0,
            maximum: App.MAX_QUANTITY,
            description: "The new number of servings; 0 removes the dish.",
          },
          spice: SiteActions.spiceSchema(),
          requests: SiteActions.requestsSchema(),
        },
      },
      execute: SiteActions.updateLine,
    };
  }

  static updateLine(args) {
    const changes = {};
    for (const key of ["quantity", "spice", "requests"]) {
      if (args[key] !== undefined) {
        changes[key] = args[key];
      }
    }
    return App.page.updateLine(args.dishId, changes);
  }

  /**
   * Describe the write that sets the card's mode and allergies.
   *
   * :return: The action definition.
   */
  static setOptionsAction() {
    return {
      name: "set_order_card_options",
      description: "Call it only when the visitor asks, or tells you how they will eat or what they are allergic to. Sets eat here or take away, and the full list of allergies the card states in Thai, replacing the old list. Returns the updated card with its new version and any allergy conflicts with its dishes, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          mode: {
            type: "string",
            enum: App.modeIds(),
            description: "eat_here or take_away.",
          },
          allergies: {
            type: "array",
            items: { type: "string", enum: App.allergenIds() },
            description: "Every allergen the visitor named. An empty list removes the allergy line.",
          },
        },
      },
      execute: SiteActions.setOptions,
    };
  }

  static setOptions(args) {
    const options = {};
    for (const key of ["mode", "allergies"]) {
      if (args[key] !== undefined) {
        options[key] = args[key];
      }
    }
    return App.page.setCardOptions(options);
  }

  /**
   * Describe the irreversible action that finalizes the order card.
   *
   * :return: The action definition.
   */
  static finalizeAction() {
    return {
      name: "finalize_order_card",
      description: "Finalize the order card when the visitor asks: it becomes a numbered saved card in this browser that can no longer be edited, and the order card starts empty. Nothing is sent to any vendor. In the turn you call it, first call website_get_food_guide_state and wait for its result: this needs the card's current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion or an empty card. Returns the saved card with its number and Thai text.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The order card's latest version in this turn: from website_get_food_guide_state, or from a card change made after that read.",
          },
        },
      },
      execute: SiteActions.finalize,
    };
  }

  static finalize(args) {
    return App.page.finalizeCard(args.expectedVersion);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
