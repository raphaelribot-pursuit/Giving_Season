export type Verdict = "yes" | "ask" | "no";

export type SourceId = "page" | "pdf";

export const SOURCES: Record<SourceId, { label: string; url: string }> = {
  page: {
    label: "NYCP Donate Food page",
    url: "https://www.nycommonpantry.org/donate-food",
  },
  pdf: {
    label: "NYCP Donation Guidelines (PDF)",
    url: "https://www.nycommonpantry.org/document/ny-common-pantry-food-0w06yx.pdf",
  },
};

export const SNAPSHOT_DATE = "December 16, 2026";

export const LIST_NAMES = {
  most: "Most-needed items",
  welcome: "Other welcome donations",
  ask: "Please contact us before donating",
  no: "Items we cannot accept",
} as const;

type ListKey = keyof typeof LIST_NAMES;

export interface Rule {
  line: string;
  list: ListKey;
  source: SourceId;
  note?: string;
  keywords: string[];
}

const verdictOf: Record<ListKey, Verdict> = {
  most: "yes",
  welcome: "yes",
  ask: "ask",
  no: "no",
};

export const RULES: Rule[] = [
  { list: "most", source: "page", line: "Canned fruit, vegetables, and proteins (such as tuna, chicken, and salmon)", keywords: ["canned", "can of", "cans", "tuna", "canned chicken", "salmon", "sardines", "canned beans", "canned corn", "canned peas", "canned soup", "soup", "beans", "chickpeas", "canned fruit", "canned vegetables", "tomato sauce", "canned tomatoes"] },
  { list: "most", source: "page", line: "Peanut butter (plastic jars only)", note: "Plastic jars only. Glass jars can't be accepted.", keywords: ["peanut butter", "pb", "nut butter", "almond butter"] },
  { list: "most", source: "page", line: "Rice, pasta, and other grains (1 lb. packages preferred)", note: "1 lb. packages preferred.", keywords: ["rice", "pasta", "spaghetti", "macaroni", "noodles", "penne", "quinoa", "grain", "grains", "couscous", "barley", "lentils", "dried beans", "flour"] },
  { list: "most", source: "page", line: "Oats and low-sugar cereals", keywords: ["oats", "oatmeal", "cereal", "granola", "cheerios", "bran flakes"] },
  { list: "most", source: "page", line: "Fruit cups and applesauce", keywords: ["fruit cup", "fruit cups", "applesauce", "apple sauce"] },
  { list: "most", source: "page", line: "Juice boxes", note: "Shelf-stable only. Juice that needs refrigeration can't be accepted.", keywords: ["juice box", "juice boxes", "juice"] },
  { list: "most", source: "page", line: "Healthy snacks in individual packages that are low in sugar, sodium, and fat", keywords: ["snack", "snacks", "granola bar", "granola bars", "crackers", "pretzels", "nuts", "trail mix", "raisins", "dried fruit", "rice cakes", "popcorn"] },
  { list: "most", source: "page", line: "Shelf-stable milk (dairy or non-dairy)", note: "Shelf-stable only. Milk that needs refrigeration can't be accepted.", keywords: ["shelf-stable milk", "shelf stable milk", "uht milk", "boxed milk", "almond milk", "oat milk", "soy milk", "powdered milk", "evaporated milk", "milk"] },

  { list: "welcome", source: "page", line: "Shelf-stable groceries", keywords: ["shelf-stable", "shelf stable", "groceries", "canned goods", "boxed", "mac and cheese", "stuffing", "mashed potatoes", "instant potatoes", "pancake mix", "cooking oil", "oil", "sugar", "salt", "spices", "tea", "coffee", "honey", "jelly", "jam"] },
  { list: "welcome", source: "page", line: "Fresh produce", keywords: ["produce", "fresh fruit", "fresh vegetables", "apples", "apple", "bananas", "banana", "oranges", "orange", "potatoes", "potato", "onions", "onion", "carrots", "carrot", "lettuce", "tomatoes", "greens", "squash", "sweet potatoes", "garlic", "lemon", "lemons", "lime", "limes", "pear", "pears", "grapes", "berries", "broccoli", "spinach", "kale", "cabbage", "peppers", "cucumber", "cucumbers", "zucchini", "celery", "vegetables", "veggies", "fruit"] },
  { list: "welcome", source: "page", line: "Prepared foods that have gone untouched", note: "Must be untouched, not expired, and stay fresh at least one to two days after donation.", keywords: ["prepared food", "prepared foods", "catering", "catered", "leftover trays", "untouched"] },
  { list: "welcome", source: "page", line: "Shelf-stable beverages (excluding soda, alcohol, or beverages requiring refrigeration)", keywords: ["water", "bottled water", "beverage", "beverages", "drinks", "sports drink", "gatorade", "coconut water"] },
  { list: "welcome", source: "page", line: "Baby formula", keywords: ["baby formula", "formula", "infant formula", "baby food"] },
  { list: "welcome", source: "page", line: "Reusable grocery bags (such as Fresh Direct bags)", keywords: ["grocery bag", "grocery bags", "reusable bag", "reusable bags", "tote", "tote bags", "fresh direct bags", "bags"] },
  { list: "welcome", source: "page", line: "Pet food", keywords: ["pet food", "dog food", "cat food", "pet"] },
  { list: "welcome", source: "page", line: "Diapers", keywords: ["diaper", "diapers", "wipes", "baby wipes", "pull-ups"] },
  { list: "welcome", source: "page", line: "Toiletries and personal hygiene products", keywords: ["toiletries", "hygiene", "soap", "shampoo", "conditioner", "toothpaste", "toothbrush", "toothbrushes", "deodorant", "lotion", "razors", "body wash", "toilet paper"] },
  { list: "welcome", source: "page", line: "Feminine hygiene products", keywords: ["feminine", "pads", "tampons", "menstrual", "period products"] },
  { list: "welcome", source: "page", line: "Paper or plastic cups (with or without lids)", keywords: ["cups", "paper cups", "plastic cups"] },
  { list: "welcome", source: "page", line: "Plastic utensils", keywords: ["utensils", "plastic utensils", "plastic forks", "forks", "spoons", "plastic knives", "cutlery"] },
  { list: "welcome", source: "page", line: "New to-go containers", note: "New containers only.", keywords: ["to-go containers", "to go containers", "takeout containers", "take-out containers", "containers"] },
  { list: "welcome", source: "page", line: "New or “like-new” bath towels and washcloths", note: "New or like-new only.", keywords: ["towel", "towels", "bath towels", "washcloth", "washcloths"] },

  { list: "ask", source: "page", line: "Frozen food", keywords: ["frozen", "frozen food", "frozen meals", "frozen vegetables", "ice cream", "frozen turkey"] },
  { list: "ask", source: "page", line: "Condiments", note: "The guidelines PDF specifies individual packages.", keywords: ["condiment", "condiments", "ketchup", "mustard", "mayo", "mayonnaise", "hot sauce", "soy sauce", "salad dressing", "dressing", "relish", "bbq sauce"] },
  { list: "ask", source: "page", line: "Food in bulk packaging", keywords: ["bulk", "bulk packaging", "50 lb", "costco size", "pallet"] },
  { list: "ask", source: "page", line: "Kitchen equipment", keywords: ["kitchen equipment", "pots", "pans", "pot", "pan", "blender", "microwave", "toaster", "appliance", "appliances", "kitchenware", "dishes", "plates"] },
  { list: "ask", source: "page", line: "Cleaning supplies", keywords: ["cleaning", "cleaning supplies", "detergent", "laundry detergent", "bleach", "dish soap", "sponges", "paper towels"] },
  { list: "ask", source: "page", line: "Medical equipment or devices", keywords: ["medical", "medical equipment", "wheelchair", "walker", "crutches", "cane", "blood pressure", "first aid", "masks"] },
  { list: "ask", source: "page", line: "Clothing", note: "The guidelines PDF says clothing is usually accepted only during a designated drive.", keywords: ["clothing", "clothes", "coat", "coats", "jacket", "jackets", "shirt", "shirts", "pants", "jeans", "shoes", "sneakers", "boots", "socks", "hats", "gloves", "scarves", "sweater", "sweaters", "hoodie"] },
  { list: "ask", source: "page", line: "Furniture", note: "The guidelines PDF says furniture is usually accepted only during a designated drive.", keywords: ["furniture", "couch", "sofa", "chair", "chairs", "table", "desk", "bed", "mattress", "dresser"] },
  { list: "ask", source: "page", line: "Books and toys", note: "The guidelines PDF says books and toys are usually accepted only during a designated drive.", keywords: ["book", "books", "toy", "toys", "games", "board games", "puzzles", "stuffed animals", "dolls", "lego"] },

  { list: "no", source: "page", line: "Pastries, cakes, candy, soda, chips, or other junk food", keywords: ["pastry", "pastries", "cake", "cakes", "cupcakes", "candy", "chocolate", "soda", "pop", "coke", "pepsi", "chips", "doritos", "cookies", "donuts", "doughnuts", "junk food", "muffins", "pie", "pies"] },
  { list: "no", source: "page", line: "Alcohol or beverages requiring refrigeration", keywords: ["alcohol", "beer", "wine", "liquor", "vodka", "whiskey", "champagne", "fresh milk", "refrigerated", "fresh juice", "eggnog"] },
  { list: "no", source: "page", line: "Prepared food that has been individually served, partially eaten, or returned from service", keywords: ["leftovers", "leftover", "half eaten", "partially eaten", "plate of", "served", "returned"] },
  { list: "no", source: "page", line: "Prepared food that is expired or will not remain fresh for at least one to two days after donation", keywords: ["spoiled", "stale", "moldy"] },
  { list: "no", source: "page", line: "Packaged food past its expiration date", keywords: ["expired", "past expiration", "out of date", "past its date", "past date"] },
  { list: "no", source: "page", line: "Food in opened containers or packaging", keywords: ["opened", "open box", "open bag", "open package", "half used", "partially used", "unsealed"] },
  { list: "no", source: "page", line: "Food in glass containers", keywords: ["glass", "glass jar", "mason jar", "glass bottle"] },
  { list: "no", source: "pdf", line: "Chopsticks", keywords: ["chopsticks", "chopstick"] },
];

const rank: Record<Verdict, number> = { yes: 0, ask: 1, no: 2 };

export interface Match {
  rule: Rule;
  verdict: Verdict;
  strength: number;
}

export interface Result {
  query: string;
  verdict: Verdict | "unknown";
  primary?: Match;
  matches: Match[];
}

function normalize(s: string) {
  return ` ${s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9\- ]+/g, " ").replace(/\s+/g, " ").trim()} `;
}

function hasKeyword(text: string, kw: string) {
  const k = normalize(kw);
  if (text.includes(k)) return true;
  if (!k.trim().endsWith("s") && text.includes(` ${k.trim()}s `)) return true;
  return false;
}

export function checkItem(query: string): Result {
  const text = normalize(query);
  const matches: Match[] = [];
  for (const rule of RULES) {
    const hits = rule.keywords.filter((kw) => hasKeyword(text, kw));
    if (hits.length) matches.push({ rule, verdict: verdictOf[rule.list], strength: Math.max(...hits.map((k) => k.length)) });
  }
  const specific = matches.filter((m) => {
    if (m.rule.line.startsWith("Shelf-stable groceries")) return matches.length === 1;
    return true;
  });
  const pool = specific.length ? specific : matches;
  if (!pool.length) return { query, verdict: "unknown", matches: [] };
  const primary = [...pool].sort((a, b) => rank[b.verdict] - rank[a.verdict] || b.strength - a.strength)[0];
  return { query, verdict: primary.verdict, primary, matches: pool };
}

export const DROP_OFF = {
  name: "East Harlem Pantry",
  address: "8 East 109th Street",
  hours: [
    { days: "Monday to Saturday", time: "9 AM – 4 PM" },
    { days: "Sunday", time: "2 PM – 4 PM" },
  ],
  mapUrl: "https://maps.app.goo.gl/dTR9pRbPnGVYRmU77",
};

export const LINKS = {
  contact: "https://www.nycommonpantry.org/contact",
  pickup: "https://www.nycommonpantry.org/contact?topic=food-rescue",
  wishlist: "https://www.amazon.com/hz/wishlist/ls/1C0UBG25TRXZT",
  volunteer: "https://www.nycommonpantry.org/volunteer",
  donate: "https://www.nycommonpantry.org/donate",
  rules: "https://www.nycommonpantry.org/donate-food",
  propublica: "https://projects.propublica.org/nonprofits/organizations/133127972",
};

export const PICKUP_THRESHOLD_LBS = 75;
