/**
 * Huggybear TCG site config.
 * Edit the values below — no build step required.
 *
 * FORMSPREE_ENDPOINT:
 *   Leave blank to use the built-in confirmation + mailto flow.
 *   To auto-email submissions, paste a Formspree form URL, e.g.
 *   "https://formspree.io/f/xxxxxxxx"
 */
window.HUGGY_CONFIG = {
  name: "Huggybear TCG",
  domain: "huggybeartcg.com",
  url: "https://huggybeartcg.com",
  email: "hello@huggybeartcg.com",
  location: "Indianapolis, IN",
  year: 2026,
  ebayUrl: "https://ebay.io/m/uhwJx5",
  whatnotUrl: "https://www.whatnot.com/user/goofball_paul",
  whatnotHandle: "@goofball_paul",
  FORMSPREE_ENDPOINT: "",
};

/**
 * BUY_RATES — posted buy prices. Change any number here and the
 * rates tables, calculator, and CSV estimator all update together.
 *
 * unit:
 *   "per1000" = dollars per 1,000 cards
 *   "perCard" = dollars per individual card
 *
 * These are editable starting defaults for Near Mint English cards.
 */
window.BUY_RATES = {
  updatedLabel: "December 2026",
  games: {
    pokemon: {
      id: "pokemon",
      name: "Pokémon",
      conditionNote: "Near Mint, English",
      categories: [
        { id: "unsorted", label: "Unsorted Bulk", amount: 20.0, unit: "per1000" },
        { id: "cu", label: "Commons & Uncommons (Sorted)", amount: 20.0, unit: "per1000" },
        { id: "holo", label: "Holos & Reverse Holos", amount: 30.0, unit: "per1000" },
        { id: "rares", label: "Regular Rares (Non-Holo)", amount: 25.0, unit: "per1000" },
        { id: "double", label: "Double Rares (ex / V / GX)", amount: 0.4, unit: "perCard" },
        { id: "vmax", label: "VMAX / VSTAR / Full Arts", amount: 0.75, unit: "perCard" },
        { id: "ir", label: "Illustration Rares / Trainer Gallery", amount: 1.0, unit: "perCard" },
      ],
    },
    mtg: {
      id: "mtg",
      name: "Magic: The Gathering",
      conditionNote: "Near Mint, English",
      categories: [
        { id: "unsorted", label: "Unsorted Bulk", amount: 10.0, unit: "per1000" },
        { id: "cu", label: "Commons & Uncommons", amount: 10.0, unit: "per1000" },
        { id: "foilcu", label: "Foil Commons & Uncommons", amount: 12.0, unit: "per1000" },
        { id: "rares", label: "Rares", amount: 40.0, unit: "per1000" },
        { id: "foilrares", label: "Foil Rares", amount: 70.0, unit: "per1000" },
        { id: "mythics", label: "Mythics", amount: 100.0, unit: "per1000" },
      ],
    },
  },
  // Collection / singles tiers, applied to TCGplayer Market.
  collectionTiers: [
    { id: "bulk", label: "Under $3", max: 3, rate: null, note: "Bulk rates" },
    { id: "t60", label: "$3 – $5", min: 3, max: 5, rate: 0.6, note: "60%" },
    { id: "t70", label: "$5 – $50", min: 5, max: 50, rate: 0.7, note: "70%" },
    { id: "t75", label: "Over $50", min: 50, rate: 0.75, note: "75%" },
  ],
};
