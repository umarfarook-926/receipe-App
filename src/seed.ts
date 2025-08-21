import { pool } from "./db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { cleanRecipe } from "./utils/parsing.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const filePath = path.join(__dirname, "..", "data", "US_recipes.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const data = JSON.parse(raw); // the file is an object keyed by ids → values are recipes

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const values = Object.values(data) as any[];

    for (const rec of values) {
      const r = cleanRecipe(rec);
      await client.query(
        `INSERT INTO recipes
         (cuisine, title, rating, prep_time, cook_time, total_time, description, nutrients, serves)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          r.cuisine,
          r.title,
          r.rating,
          r.prep_time,
          r.cook_time,
          r.total_time,
          r.description,
          r.nutrients,
          r.serves
        ]
      );
    }
    await client.query("COMMIT");
    console.log(`Inserted ${values.length} recipes`);
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
  } finally {
    client.release();
  }
  process.exit(0);
}

main();
