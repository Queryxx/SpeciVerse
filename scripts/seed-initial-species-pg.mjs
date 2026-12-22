import { readFileSync, existsSync } from "node:fs";
import { Client } from "pg";

function loadEnv(filepath) {
  if (!existsSync(filepath)) return {};
  const env = {};
  for (const line of readFileSync(filepath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    env[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }
  return env;
}

const envProd = loadEnv(new URL("../.env.production", import.meta.url));

const initialSpecies = [
  {
    name: "Snow leopard",
    scientific_name: "Panthera uncia",
    category: "Mammals",
    region: "Central Asia",
    status: "Vulnerable",
    status_tone: "watch",
    introduction: "On the high, wind-cut ridges of Central Asia, a ghost moves almost without a sound. The snow leopard is made for a life above the tree line, where the air is thin and the slopes seem to fall away forever.",
    habitat: "High mountain ranges",
    diet: "Wild sheep & goats",
    wild_population: "Fewer than 10,000 adults",
    field_note: "Look for rounded tracks along a ridge crest: these elusive cats often travel predictable routes between rocky outcrops.",
    fact_1: "Long, balancing tail",
    fact_2: "Lives at high altitudes",
    fact_3: "Active mostly at dawn",
    image_alt: "Snow leopard crossing a rugged, snow-covered mountain ledge",
    cloudinary_public_id: "seed_snow_leopard",
    cloudinary_secure_url: "https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=1200&q=80",
    image_width: 1200,
    image_height: 900,
    image_format: "jpg",
  },
  {
    name: "Red fox",
    scientific_name: "Vulpes vulpes",
    category: "Mammals",
    region: "North America & Eurasia",
    status: "Least concern",
    status_tone: "safe",
    introduction: "A flash of russet at the forest edge, then stillness. The red fox is a quiet, adaptable neighbour, at home in deep woods, open farmland, and the margins of busy towns.",
    habitat: "Forests, grasslands & urban fringes",
    diet: "Small rodents, berries & insects",
    wild_population: "Widespread & common",
    field_note: "Listen for a sharp, high bark at dusk in late winter: foxes use a wide vocabulary of calls across territory borders.",
    fact_1: "Caches surplus food",
    fact_2: "Highly adaptable",
    fact_3: "Exceptional hearing",
    image_alt: "Red fox paused among green grasses and pine needles",
    cloudinary_public_id: "seed_red_fox",
    cloudinary_secure_url: "https://images.unsplash.com/photo-1516934024742-b461fba47600?auto=format&fit=crop&w=1200&q=80",
    image_width: 1200,
    image_height: 900,
    image_format: "jpg",
  },
  {
    name: "Monarch butterfly",
    scientific_name: "Danaus plexippus",
    category: "Insects",
    region: "The Americas",
    status: "Endangered",
    status_tone: "watch",
    introduction: "Painted orange and black, the monarch carries a remarkable map in its wings. Over generations, these delicate travellers cross whole continents, finding their way to sheltered winter forests.",
    habitat: "Fields, meadows & milkweed corridors",
    diet: "Flower nectar & milkweed leaves",
    wild_population: "Steeply declining",
    field_note: "Check the underside of broad milkweed leaves in early summer: a tiny, ribbed white egg often marks the start of the next generation.",
    fact_1: "Multi-generation migration",
    fact_2: "Toxic to predators",
    fact_3: "Navigates by the sun",
    image_alt: "Monarch butterfly perched on a bright blooming wildflower",
    cloudinary_public_id: "seed_monarch_butterfly",
    cloudinary_secure_url: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1200&q=80",
    image_width: 1200,
    image_height: 900,
    image_format: "jpg",
  },
  {
    name: "Green sea turtle",
    scientific_name: "Chelonia mydas",
    category: "Reptiles",
    region: "Tropical oceans worldwide",
    status: "Endangered",
    status_tone: "watch",
    introduction: "A green sea turtle glides as if the current were carrying it. It may cross an ocean to return to the very beach where its own journey began, guided by a shoreline it has never forgotten.",
    habitat: "Warm coastal waters & coral reefs",
    diet: "Seagrasses & marine algae",
    wild_population: "Threatened globally",
    field_note: "Look for broad flipper tracks leading up the sand above the high-tide line: nesting females crawl ashore under the cover of dark.",
    fact_1: "Navigates by magnetic fields",
    fact_2: "Primarily herbivorous",
    fact_3: "Can hold breath for hours",
    image_alt: "Green sea turtle swimming through turquoise tropical reef water",
    cloudinary_public_id: "seed_green_sea_turtle",
    cloudinary_secure_url: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80",
    image_width: 1200,
    image_height: 900,
    image_format: "jpg",
  },
];

let url = envProd.DATABASE_URL.replace(/([?&])channel_binding=[^&]*(&|$)/g, "$1").replace(/[?&]$/, "");
const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  const userRes = await client.query("SELECT id FROM users LIMIT 1");
  const userId = userRes.rows[0]?.id;
  if (!userId) {
    console.error("No user found in Neon DB to attribute species to.");
    process.exit(1);
  }

  const countRes = await client.query("SELECT count(*)::text AS count FROM species");
  if (Number(countRes.rows[0]?.count ?? 0) === 0) {
    console.log("Seeding initial 4 species into Neon DB...");
    for (const s of initialSpecies) {
      await client.query(
        `INSERT INTO species (
          name, scientific_name, category, region, status, status_tone,
          introduction, habitat, diet, wild_population, field_note,
          fact_1, fact_2, fact_3, image_alt,
          cloudinary_public_id, cloudinary_secure_url,
          image_width, image_height, image_format, created_by
        ) VALUES (
          $1, $2, $3::species_category, $4, $5::conservation_status, $6::status_tone,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15,
          $16, $17,
          $18, $19, $20, $21
        )`,
        [
          s.name, s.scientific_name, s.category, s.region, s.status, s.status_tone,
          s.introduction, s.habitat, s.diet, s.wild_population, s.field_note,
          s.fact_1, s.fact_2, s.fact_3, s.image_alt,
          s.cloudinary_public_id, s.cloudinary_secure_url,
          s.image_width, s.image_height, s.image_format, userId
        ]
      );
    }
    console.log("Seeding complete! Initial species are now real database records.");
  } else {
    console.log(`Neon DB already has ${countRes.rows[0].count} species.`);
  }
} catch (e) {
  console.error("Seeding error:", e.message);
} finally {
  await client.end().catch(() => {});
}
