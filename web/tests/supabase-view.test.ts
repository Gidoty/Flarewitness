import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The public view witness_site_month is readable by anon, so the minimum cell size of 3 must be in the
 * database, not only on the website. This guard reads the latest definition of the view from the
 * migrations and checks that every count column is NULL below 3. The behavioural check against a real
 * database is supabase/tests/witness_site_month.sql.
 */
const dir = path.join(process.cwd(), "..", "supabase", "migrations");
const latest = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(path.join(dir, f), "utf8"))
  .filter((sql) => /create (or replace )?view public\.witness_site_month/i.test(sql))
  .at(-1)!;

describe("witness_site_month minimum cell size", () => {
  const body = latest.slice(latest.search(/create (or replace )?view public\.witness_site_month/i)).split(/from public\.witness_reports/i)[0];
  const columns = ["reports", "unlit", "smell", "black_smoke", "loud"];

  it("defines every count column", () => {
    for (const c of columns) expect(body).toMatch(new RegExp(`\\bas ${c}\\b`));
  });
  it.each(columns.filter((c) => c !== "reports"))("hides %s unless that sub-count is at least 3", (c) => {
    const expr = body.split(new RegExp(`\\bas ${c}\\b`))[0].split(/,\s*\n\s*(?=case when)/i).at(-1)!.trim();
    // "case when count(*) filter (where ...) >= 3 then ...": the condition is this column's own count.
    expect(expr).toMatch(/^case when count\(\*\) filter \(where [\s\S]*?\)\s*>= 3\s+then/i);
  });
  it("hides the total below 3", () => {
    expect(body).toMatch(/case when count\(\*\) >= 3 then count\(\*\) end as reports/);
  });
  it("still excludes test and unaccepted reports", () => {
    expect(latest).toMatch(/where status = 'accepted' and not is_test/);
  });
});
