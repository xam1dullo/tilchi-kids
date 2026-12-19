import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { migrationSql } from "./test-d1";

function seeded() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const name of ["0001_init.sql", "0002_accounts_progress.sql", "0003_curriculum_srs.sql"]) {
    sqlite.exec(migrationSql(name));
  }
  sqlite.exec(`
    INSERT INTO curriculum_topics (id, order_index, title_uz, title_en, description_uz, art_url, is_published, created_at, updated_at)
    VALUES ('topic-colors', 1, 'Ranglar', 'Colors', 'Ranglar', '/art.png', 1, 1, 1);
    INSERT INTO curriculum_lessons (id, topic_id, order_index, title_uz, game_type, is_published, created_at, updated_at)
    VALUES ('colors-1', 'topic-colors', 1, 'Ranglar', 'listen', 1, 1, 1);
    INSERT INTO curriculum_lesson_items (id, lesson_id, word_id, order_index, type, payload_json, created_at, updated_at)
    VALUES
      ('c1-1', 'colors-1', 'w-red', 1, 'listen', '{"id":"c1-1","promptUz":"Eshit va mevalardan top"}', 1, 11),
      ('c1-2', 'colors-1', 'w-blue', 2, 'listen', '{"id":"c1-2","promptUz":"Eshit va mevalardan top"}', 1, 11);
  `);
  return sqlite;
}

function prompt(sqlite: DatabaseSync, id: string) {
  return sqlite
    .prepare("SELECT json_extract(payload_json, '$.promptUz') AS prompt, updated_at FROM curriculum_lesson_items WHERE id = ?")
    .get(id) as { prompt: string; updated_at: number };
}

describe("0004 c1-1 prompt migration", () => {
  it("rewrites only the old c1-1 fruit prompt and leaves other items alone", () => {
    const sqlite = seeded();
    sqlite.exec(migrationSql("0004_c1_1_prompt.sql"));
    expect(prompt(sqlite, "c1-1").prompt).toBe("Eshit va rangni top");
    expect(prompt(sqlite, "c1-1").updated_at).toBeGreaterThan(11);
    expect(prompt(sqlite, "c1-2")).toEqual({ prompt: "Eshit va mevalardan top", updated_at: 11 });
  });

  it("does not overwrite an admin prompt on c1-1", () => {
    const sqlite = seeded();
    sqlite.exec(`UPDATE curriculum_lesson_items SET payload_json = '{"id":"c1-1","promptUz":"Admin matni"}' WHERE id = 'c1-1'`);
    sqlite.exec(migrationSql("0004_c1_1_prompt.sql"));
    expect(prompt(sqlite, "c1-1")).toEqual({ prompt: "Admin matni", updated_at: 11 });
  });
});
