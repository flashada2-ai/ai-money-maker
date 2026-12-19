# Thai Street Food Guide

An agentic website for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

Visitors learn what common Thai street dishes are: what goes in them, the allergens they usually contain, how spicy they are and whether they can be made vegetarian. They then build an **order card in Thai**, with their spice level, requests such as "no peanuts", and a clear allergy statement, to show to a street food vendor.

An AI assistant built on the [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) MVP profile runs in the page. It uses the same functions as the page's own buttons:

| Action | Effect | Wraps |
| --- | --- | --- |
| `get_food_guide_state` | read | `App.page.getState()` |
| `find_dishes` | read | `App.filterDishes()` |
| `add_to_order_card` | write | `App.page.addToCard()` |
| `update_order_card_line` | write | `App.page.updateLine()` |
| `set_order_card_options` | write | `App.page.setCardOptions()` |
| `finalize_order_card` | irreversible (the visitor confirms in a dialog) | `App.page.finalizeCard()` |

The network is one front agent, `street_food_guide`, in `thai_street_food_guide.hocon`. It answers only from tool results and never names stalls, prices or reviews. Other agent sites can call this network; its bridge (`bridge/bridge-actions.js`) shares the two public dish reads with every site, and no visitor's order card.

The assistant uses the visitor's own key (BYOK). The default router is Otari; OpenRouter and other providers can be picked in **⚙ AI model settings**. The site holds no keys.

## Honesty about the data

The dishes are described as they are usually made in Thailand. Recipes vary between vendors, so the guide never claims a dish is safe for an allergy. It tells visitors to show the allergy line and check with the vendor. It is not medical advice.

## Run it locally

From the root of a clone of `cognizant-ai-labs/agentic-web`:

```shell
node skills/agentify-website/scripts/serve_site.mjs <path-to-this-folder> --port 8080
```

Then open http://127.0.0.1:8080/.

## Build and test

```shell
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs thai_street_food_guide.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node <agentic-web>/conformance/check_site.mjs https://<published-site>/
```

`runtime/` is the agentic-web browser runtime, copied unchanged. Do not edit it, `thai_street_food_guide.network.json`, `agent-mcp.json`, `.well-known/` or the two generated files in `bridge/` by hand: change the `.hocon` or the manifest and rebuild.

## Hosting

Any static host works. Serve `agent-manifest.json`, `thai_street_food_guide.network.json`, `links.json`, `agent-mcp.json` and the two `.well-known/` files with `Access-Control-Allow-Origin: *`; GitHub Pages does this by default. `.nojekyll` keeps the `.well-known/` folder published there.
