// The guide's data: common Thai street dishes, the allergens it tracks, and the Thai
// phrases the order card uses. This module has no page code, so the page script and the
// action bridge can both import it.
//
// The facts are general descriptions of how each dish is usually made in Thailand.
// Recipes differ from vendor to vendor, so the guide never promises what one stall uses.

/**
 * Static data for the Thai Street Food Guide.
 */
export class GuideData {
  /**
   * What the guide is, and the warning every answer about allergens must carry.
   */
  static ABOUT = {
    name: "Thai Street Food Guide",
    coverage: "Common Thai street dishes and drinks, how they are usually made, the allergens they usually contain, and Thai phrases for ordering.",
    warning: "Recipes vary from vendor to vendor. This guide describes how a dish is usually made, not what a particular stall uses. With a food allergy, show the allergy line of your order card and check with the vendor before you eat.",
    notCovered: "Specific stalls, restaurants, addresses, opening hours, prices, reviews, delivery, payment and bookings.",
  };

  /**
   * The allergens the guide tracks, with the Thai words the order card uses.
   */
  static ALLERGENS = [
    { id: "peanut", label: "Peanuts", thai: "ถั่วลิสง" },
    { id: "shellfish", label: "Shellfish (shrimp, crab, oyster sauce, shrimp paste)", thai: "อาหารทะเลมีเปลือก (กุ้ง ปู หอย)" },
    { id: "fish", label: "Fish (including fish sauce)", thai: "ปลาและน้ำปลา" },
    { id: "egg", label: "Egg", thai: "ไข่" },
    { id: "soy", label: "Soy", thai: "ถั่วเหลือง" },
    { id: "wheat", label: "Wheat / gluten", thai: "แป้งสาลี (กลูเตน)" },
    { id: "dairy", label: "Milk / dairy", thai: "นมวัว" },
    { id: "sesame", label: "Sesame", thai: "งา" },
  ];

  /**
   * Spice levels: 0 is not spicy, 3 is very spicy. The order card's spice choices.
   */
  static SPICE_LEVELS = [
    { level: 0, label: "Not spicy" },
    { level: 1, label: "Mild" },
    { level: 2, label: "Medium" },
    { level: 3, label: "Very spicy" },
  ];

  static SPICE_CHOICES = [
    { id: "default", label: "As the vendor makes it", thai: "" },
    { id: "none", label: "Not spicy", thai: "ไม่เผ็ด" },
    { id: "mild", label: "A little spicy", thai: "เผ็ดน้อย" },
    { id: "medium", label: "Medium spicy", thai: "เผ็ดกลาง" },
    { id: "hot", label: "Very spicy", thai: "เผ็ดมาก" },
  ];

  /**
   * Requests a visitor can add to one dish on the order card.
   */
  static REQUESTS = [
    { id: "no_peanut", label: "No peanuts", thai: "ไม่ใส่ถั่วลิสง" },
    { id: "no_shrimp", label: "No shrimp or dried shrimp", thai: "ไม่ใส่กุ้งและกุ้งแห้ง" },
    { id: "no_fish_sauce", label: "No fish sauce", thai: "ไม่ใส่น้ำปลา" },
    { id: "no_egg", label: "No egg", thai: "ไม่ใส่ไข่" },
    { id: "no_msg", label: "No MSG", thai: "ไม่ใส่ผงชูรส" },
    { id: "vegetarian", label: "Vegetarian, no meat", thai: "ขอแบบมังสวิรัติ ไม่ใส่เนื้อสัตว์" },
    { id: "fried_egg", label: "Add a fried egg", thai: "เพิ่มไข่ดาว" },
    { id: "less_sweet", label: "Less sweet", thai: "หวานน้อย" },
  ];

  /**
   * How the visitor will eat: the order card's first line.
   */
  static MODES = [
    { id: "eat_here", label: "Eat here", thai: "ทานที่ร้าน" },
    { id: "take_away", label: "Take away", thai: "ใส่กล่องกลับบ้าน" },
  ];

  static CATEGORIES = [
    { id: "noodles", label: "Noodles" },
    { id: "rice", label: "Rice dishes" },
    { id: "curry_soup", label: "Curries and soups" },
    { id: "salad", label: "Salads" },
    { id: "grill", label: "Grilled" },
    { id: "sweet", label: "Sweets" },
    { id: "drink", label: "Drinks" },
  ];

  /**
   * The dishes. allergens: usually in the standard recipe. mayContain: in common
   * versions or side sauces. vegetarian: "yes" (usually meat-free), "on_request" (many
   * vendors can leave the meat, fish sauce and shrimp out) or "no".
   */
  static DISHES = [
    {
      id: "pad_thai",
      nameEn: "Pad Thai",
      nameTh: "ผัดไทย",
      romanized: "phat thai",
      category: "noodles",
      description: "Stir-fried thin rice noodles with tamarind, egg, tofu and bean sprouts, usually with shrimp or dried shrimp. Crushed peanuts, lime and chilli flakes come on the side.",
      ingredients: ["rice noodles", "egg", "tofu", "dried shrimp or fresh shrimp", "bean sprouts", "garlic chives", "tamarind", "palm sugar", "fish sauce", "peanuts"],
      allergens: ["egg", "peanut", "shellfish", "fish", "soy"],
      mayContain: [],
      spice: 0,
      vegetarian: "on_request",
      note: "Ask for no peanuts if needed: they are often sprinkled on top, not only served on the side.",
    },
    {
      id: "pad_see_ew",
      nameEn: "Pad See Ew",
      nameTh: "ผัดซีอิ๊ว",
      romanized: "phat si-io",
      category: "noodles",
      description: "Wide rice noodles stir-fried with dark soy sauce, egg and Chinese kale, usually with pork or chicken.",
      ingredients: ["wide rice noodles", "dark soy sauce", "egg", "Chinese kale", "pork or chicken", "garlic"],
      allergens: ["egg", "soy", "wheat"],
      mayContain: ["shellfish"],
      spice: 0,
      vegetarian: "on_request",
      note: "Many vendors add oyster sauce. Thai soy sauces usually contain wheat.",
    },
    {
      id: "boat_noodles",
      nameEn: "Boat noodles",
      nameTh: "ก๋วยเตี๋ยวเรือ",
      romanized: "kuai-tiao ruea",
      category: "noodles",
      description: "Small bowls of rice noodles with pork or beef in a dark, spiced broth seasoned with soy sauce. The broth is often thickened with pig's or cow's blood.",
      ingredients: ["rice noodles", "pork or beef", "meatballs", "dark broth", "soy sauce", "spices", "morning glory", "blood (often)"],
      allergens: ["soy", "wheat", "fish"],
      mayContain: [],
      spice: 2,
      vegetarian: "no",
      note: "Ask whether the broth has blood if you avoid it.",
    },
    {
      id: "clear_noodle_soup",
      nameEn: "Clear noodle soup",
      nameTh: "ก๋วยเตี๋ยวน้ำใส",
      romanized: "kuai-tiao nam sai",
      category: "noodles",
      description: "Rice noodles in a clear pork or chicken broth with sliced meat and meatballs. You season it yourself with the sugar, chilli flakes, fish sauce and chilli vinegar on the table.",
      ingredients: ["rice noodles", "clear broth", "pork or chicken", "meatballs", "bean sprouts", "fried garlic", "spring onion"],
      allergens: ["fish"],
      mayContain: ["soy", "wheat"],
      spice: 0,
      vegetarian: "on_request",
      note: "Meatballs often contain fish or flour. The table condiments include fish sauce.",
    },
    {
      id: "khao_soi",
      nameEn: "Khao Soi",
      nameTh: "ข้าวซอย",
      romanized: "khao soi",
      category: "noodles",
      description: "Northern Thai curry noodle soup with coconut milk and egg noodles, topped with crispy fried noodles. Usually chicken or beef, with pickled mustard greens, shallots and lime on the side.",
      ingredients: ["egg noodles", "coconut milk", "curry paste", "chicken or beef", "crispy noodles", "pickled mustard greens", "shallots", "lime"],
      allergens: ["wheat", "egg", "fish"],
      mayContain: ["shellfish"],
      spice: 2,
      vegetarian: "no",
      note: "Some curry pastes contain shrimp paste.",
    },
    {
      id: "khao_man_gai",
      nameEn: "Khao Man Gai",
      nameTh: "ข้าวมันไก่",
      romanized: "khao man kai",
      category: "rice",
      description: "Poached chicken on rice cooked in chicken broth and fat, with a sauce of fermented soybeans, ginger, garlic and chilli, and a small bowl of clear soup.",
      ingredients: ["poached chicken", "rice cooked in chicken broth", "garlic", "ginger", "fermented soybean sauce", "chilli", "cucumber"],
      allergens: ["soy", "wheat"],
      mayContain: [],
      spice: 1,
      vegetarian: "no",
      note: "The heat is in the sauce, which comes on the side.",
    },
    {
      id: "pad_krapow",
      nameEn: "Holy basil stir-fry",
      nameTh: "ผัดกะเพรา",
      romanized: "phat kaphrao",
      category: "rice",
      description: "Minced pork or chicken stir-fried with holy basil, chilli and garlic, served over rice, often with a fried egg on top.",
      ingredients: ["minced pork or chicken", "holy basil", "chilli", "garlic", "oyster sauce", "soy sauce", "fish sauce", "rice", "fried egg (optional)"],
      allergens: ["soy", "wheat", "fish", "shellfish"],
      mayContain: ["egg"],
      spice: 3,
      vegetarian: "on_request",
      note: "Oyster sauce is a shellfish allergen. Some vendors can make it with tofu or mushrooms.",
    },
    {
      id: "khao_pad",
      nameEn: "Thai fried rice",
      nameTh: "ข้าวผัด",
      romanized: "khao phat",
      category: "rice",
      description: "Rice stir-fried with egg, onion and a choice of meat or shrimp, served with lime, cucumber and chillies in fish sauce on the side.",
      ingredients: ["rice", "egg", "onion", "pork, chicken or shrimp", "soy sauce", "lime", "cucumber"],
      allergens: ["egg", "soy", "wheat"],
      mayContain: ["fish", "shellfish"],
      spice: 0,
      vegetarian: "on_request",
      note: "The side sauce, phrik nam pla, is chillies in fish sauce.",
    },
    {
      id: "jok",
      nameEn: "Rice porridge",
      nameTh: "โจ๊ก",
      romanized: "chok",
      category: "rice",
      description: "Smooth rice porridge with minced pork balls, ginger and spring onion, often with an egg. A common breakfast.",
      ingredients: ["rice", "minced pork", "ginger", "spring onion", "egg (often)", "white pepper", "soy sauce"],
      allergens: ["soy", "wheat"],
      mayContain: ["egg"],
      spice: 0,
      vegetarian: "no",
      note: "",
    },
    {
      id: "tom_yum_goong",
      nameEn: "Tom Yum Goong",
      nameTh: "ต้มยำกุ้ง",
      romanized: "tom yam kung",
      category: "curry_soup",
      description: "Hot and sour shrimp soup with lemongrass, galangal, kaffir lime leaves, chilli and lime. The creamy version (nam khon) adds milk or chilli paste.",
      ingredients: ["shrimp", "lemongrass", "galangal", "kaffir lime leaves", "chilli", "lime", "fish sauce", "mushrooms"],
      allergens: ["shellfish", "fish"],
      mayContain: ["dairy", "soy"],
      spice: 3,
      vegetarian: "no",
      note: "The creamy version often uses evaporated milk.",
    },
    {
      id: "green_curry",
      nameEn: "Green curry",
      nameTh: "แกงเขียวหวาน",
      romanized: "kaeng khiao wan",
      category: "curry_soup",
      description: "Coconut milk curry with green curry paste, Thai eggplant and basil, usually with chicken, eaten with rice.",
      ingredients: ["green curry paste", "coconut milk", "chicken", "Thai eggplant", "Thai basil", "fish sauce", "palm sugar"],
      allergens: ["shellfish", "fish"],
      mayContain: [],
      spice: 3,
      vegetarian: "no",
      note: "Most curry pastes contain shrimp paste. Vegetarian (jay) shops make their own paste.",
    },
    {
      id: "massaman",
      nameEn: "Massaman curry",
      nameTh: "แกงมัสมั่น",
      romanized: "kaeng matsaman",
      category: "curry_soup",
      description: "Mild, rich coconut milk curry with potato, onion, peanuts and warm spices, usually with beef or chicken.",
      ingredients: ["massaman curry paste", "coconut milk", "beef or chicken", "potato", "onion", "peanuts", "tamarind", "fish sauce"],
      allergens: ["peanut", "shellfish", "fish"],
      mayContain: [],
      spice: 1,
      vegetarian: "no",
      note: "The paste usually contains shrimp paste.",
    },
    {
      id: "som_tam",
      nameEn: "Green papaya salad",
      nameTh: "ส้มตำไทย",
      romanized: "som tam thai",
      category: "salad",
      description: "Shredded green papaya pounded with chilli, garlic, lime, fish sauce and palm sugar, with tomatoes, long beans, dried shrimp and peanuts.",
      ingredients: ["green papaya", "chilli", "garlic", "lime", "fish sauce", "palm sugar", "dried shrimp", "peanuts", "tomato", "long beans"],
      allergens: ["peanut", "shellfish", "fish"],
      mayContain: [],
      spice: 3,
      vegetarian: "on_request",
      note: "Made to order, so the chilli count is easy to change. Som tam pu and som tam pla ra add crab or fermented fish.",
    },
    {
      id: "larb",
      nameEn: "Larb",
      nameTh: "ลาบ",
      romanized: "lap",
      category: "salad",
      description: "Minced pork or chicken salad from Isan with lime, fish sauce, toasted rice powder, chilli flakes, shallots and mint.",
      ingredients: ["minced pork or chicken", "lime", "fish sauce", "toasted rice powder", "chilli flakes", "shallots", "mint"],
      allergens: ["fish"],
      mayContain: [],
      spice: 3,
      vegetarian: "no",
      note: "",
    },
    {
      id: "moo_ping",
      nameEn: "Grilled pork skewers",
      nameTh: "หมูปิ้ง",
      romanized: "mu ping",
      category: "grill",
      description: "Sweet marinated pork grilled on skewers over charcoal, usually eaten with sticky rice, often for breakfast.",
      ingredients: ["pork", "garlic", "coriander root", "palm sugar", "soy sauce", "oyster sauce", "coconut milk"],
      allergens: ["soy", "wheat", "shellfish"],
      mayContain: ["fish"],
      spice: 0,
      vegetarian: "no",
      note: "",
    },
    {
      id: "gai_yang",
      nameEn: "Grilled chicken",
      nameTh: "ไก่ย่าง",
      romanized: "kai yang",
      category: "grill",
      description: "Marinated chicken grilled over charcoal, served with sticky rice and nam chim jaeo, a dipping sauce of chilli, fish sauce, lime and toasted rice.",
      ingredients: ["chicken", "garlic", "coriander root", "soy sauce", "fish sauce", "dipping sauce with chilli and toasted rice"],
      allergens: ["soy", "wheat", "fish"],
      mayContain: [],
      spice: 1,
      vegetarian: "no",
      note: "The heat is in the dipping sauce.",
    },
    {
      id: "mango_sticky_rice",
      nameEn: "Mango sticky rice",
      nameTh: "ข้าวเหนียวมะม่วง",
      romanized: "khao niao mamuang",
      category: "sweet",
      description: "Sweet sticky rice with ripe mango and salted, sweetened coconut cream, often topped with toasted mung beans or sesame seeds.",
      ingredients: ["sticky rice", "ripe mango", "coconut cream", "sugar", "salt", "toasted mung beans or sesame seeds"],
      allergens: [],
      mayContain: ["sesame"],
      spice: 0,
      vegetarian: "yes",
      note: "",
    },
    {
      id: "kanom_krok",
      nameEn: "Coconut rice pancakes",
      nameTh: "ขนมครก",
      romanized: "khanom khrok",
      category: "sweet",
      description: "Small cups of rice flour and coconut milk batter cooked in a dimpled pan, crisp outside and soft inside, sometimes topped with spring onion or corn.",
      ingredients: ["rice flour", "coconut milk", "sugar", "salt", "spring onion or corn (optional)"],
      allergens: [],
      mayContain: [],
      spice: 0,
      vegetarian: "yes",
      note: "",
    },
    {
      id: "roti",
      nameEn: "Banana roti",
      nameTh: "โรตีกล้วย",
      romanized: "roti kluai",
      category: "sweet",
      description: "Thin wheat dough fried on a griddle, folded around banana and egg, then topped with sweetened condensed milk and sugar.",
      ingredients: ["wheat flour", "egg", "banana", "margarine or butter", "sweetened condensed milk", "sugar"],
      allergens: ["wheat", "egg", "dairy"],
      mayContain: [],
      spice: 0,
      vegetarian: "yes",
      note: "",
    },
    {
      id: "cha_yen",
      nameEn: "Thai iced tea",
      nameTh: "ชาเย็น",
      romanized: "cha yen",
      category: "drink",
      description: "Strong black tea with sugar, sweetened condensed milk and evaporated milk, poured over ice.",
      ingredients: ["black tea", "sugar", "sweetened condensed milk", "evaporated milk", "ice"],
      allergens: ["dairy"],
      mayContain: [],
      spice: 0,
      vegetarian: "yes",
      note: "You can ask for it less sweet: wan noi (หวานน้อย).",
    },
  ];
}
