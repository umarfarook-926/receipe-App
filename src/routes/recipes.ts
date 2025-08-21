import { Router } from "express";
import { pool } from "../db.js";
import { parseOp } from "../utils/parsing.js";

const router = Router();

/**
 * GET /api/recipes?page=&limit=
 * Sorted by rating DESC (NULLS LAST) + pagination
 */
router.get("/", async (req, res) => {
  const page = Math.max(parseInt(String(req.query.page || 1), 10), 1);
  const limit = Math.min(Math.max(parseInt(String(req.query.limit || 10), 10), 1), 100);
  const offset = (page - 1) * limit;

  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT id, title, cuisine, rating, prep_time, cook_time, total_time, description, nutrients, serves
       FROM recipes
       ORDER BY rating DESC NULLS LAST
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const totalRes = await client.query("SELECT COUNT(*)::int AS count FROM recipes");
    const total = totalRes.rows[0].count;

    res.json({ page, limit, total, data: rows });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  } finally {
    client.release();
  }
});

/**
 * GET /api/recipes/search?calories=<=400&title=pie&cuisine=Southern%20Recipes&total_time=<=120&rating=>=4.5
 */
router.get("/search", async (req, res) => {
  const { title, cuisine } = req.query as { title?: string; cuisine?: string };
  const rating = parseOp(req.query.rating as string | undefined);
  const totalTime = parseOp(req.query.total_time as string | undefined);
  const calories = parseOp(req.query.calories as string | undefined);

  const where: string[] = [];
  const params: any[] = [];

  if (title) {
    params.push(`%${title}%`);
    where.push(`title ILIKE $${params.length}`);
  }
  if (cuisine) {
    params.push(cuisine);
    where.push(`cuisine = $${params.length}`);
  }
  if (rating) {
    params.push(rating.val);
    where.push(`rating ${rating.op} $${params.length}`);
  }
  if (totalTime) {
    params.push(totalTime.val);
    where.push(`total_time ${totalTime.op} $${params.length}`);
  }
  if (calories) {
    // nutrients.calories is like "389 kcal" → extract number w/ regexp
    // Convert to integer and compare
    params.push(calories.val);
    where.push(`
      COALESCE( NULLIF( REGEXP_REPLACE(nutrients->>'calories', '[^0-9.]', '', 'g'), '' )::float, NULL )
      ${calories.op} $${params.length}
    `);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT id, title, cuisine, rating, prep_time, cook_time, total_time, description, nutrients, serves
       FROM recipes
       ${whereSql}
       ORDER BY rating DESC NULLS LAST
       LIMIT 200`,
      params
    );
    res.json({ data: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  } finally {
    client.release();
  }
});

export default router;
