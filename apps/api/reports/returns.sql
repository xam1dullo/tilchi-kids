-- One observation per course profile. Day 7 must have ended in Tashkent.
WITH bounds AS (
  SELECT date('now', '+5 hours', '-13 days') AS first_day,
         date('now', '+5 hours', '-8 days') AS last_day,
         date('now', '+5 hours') AS today
), activity AS (
  SELECT p.owner_id, d.value ->> '$.day' AS day,
         min(d.value ->> '$.day') OVER (PARTITION BY p.owner_id) AS anchor
  FROM kids_progress AS p, json_each(p.snapshot, '$.profile.weeklyDays') AS d, bounds
  WHERE d.type = 'object' AND (d.value ->> '$.lessons') > 0
    AND (d.value ->> '$.day') >= first_day AND (d.value ->> '$.day') < today
), profiles AS (
  SELECT CASE WHEN substr(owner_id, -3) = ':ru' THEN 'ru' ELSE 'en' END AS course,
         max(day = date(anchor, '+1 day')) AS day1,
         max(day = date(anchor, '+7 days')) AS day7
  FROM activity, bounds
  WHERE anchor <= last_day
  GROUP BY owner_id
), totals AS (
  SELECT course, count(*) AS eligible,
         sum(day1) AS returned1, sum(day7) AS returned7
  FROM profiles
  GROUP BY course
  HAVING count(*) >= 10
), masked AS (
  SELECT course, eligible,
         CASE WHEN returned1 BETWEEN 5 AND eligible - 5 THEN returned1 END AS d1,
         CASE WHEN returned7 BETWEEN 5 AND eligible - 5 THEN returned7 END AS d7
  FROM totals
)
SELECT first_day, last_day, course, eligible,
       d1, round(100.0 * d1 / eligible, 1) AS d1_pct,
       d7, round(100.0 * d7 / eligible, 1) AS d7_pct
FROM masked, bounds
ORDER BY course;
