-- Correct the stored c1-1 prompt for databases seeded before the bundled copy changed.
-- Only the old fruit prompt is replaced, so an admin edit to any other text stays.
-- The read-time patch in curriculum-repo.ts stays until this migration has been applied everywhere.
UPDATE curriculum_lesson_items
SET payload_json = json_set(payload_json, '$.promptUz', 'Eshit va rangni top'),
    updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE id = 'c1-1'
  AND json_extract(payload_json, '$.promptUz') = 'Eshit va mevalardan top';
