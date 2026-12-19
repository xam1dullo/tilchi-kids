import type { Context } from "hono";
import type { KidsEnv } from "../auth";
import { russianBank } from "../data/russian";
import { createDrizzle, loadCurriculumBank } from "../db/curriculum-repo";

export async function courseBank(c: Context<KidsEnv>, db = createDrizzle(c.env.DB)) {
  const bank = await loadCurriculumBank(db, c.env.DB);
  return c.get("course") === "ru" ? russianBank(bank) : bank;
}
