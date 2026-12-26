import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { simulation } from "../../lib/validation/simulation";
it("saves, restores and rolls back snapshots with RLS and parent checks", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID(),
    id = crypto.randomUUID();
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
 grant usage on schema auth to authenticated;`);
    await db.exec(
      readFileSync(
        "supabase/migrations/202612270001_foundation.sql",
        "utf8",
      ).replace(/^\uFEFF/, ""),
    );
    await db.exec(`set role authenticated; set app.uid='${a}'`);
    const data = simulation.parse({
      start: "2027-01",
      baseScore: 640,
      scenarios: [
        {
          month: "2027-04",
          id: crypto.randomUUID(),
          action: "Test",
          description: "Example",
          type: "loan",
          frequency: "once",
          impact: 35,
          timeframe: 2,
        },
      ],
    });
    await db.query("insert into fc_simulations(id,snapshot) values($1,$2)", [
      id,
      JSON.stringify(data),
    ]);
    const load = async () =>
      (await db.query("select snapshot from fc_simulations")).rows;
    expect(await load()).toEqual([{ snapshot: data }]);
    await expect(
      db.transaction(async (tx) => {
        await tx.exec(
          "update fc_simulations set snapshot=jsonb_set(snapshot,'{baseScore}','750')",
        );
        await tx.exec("update fc_simulations set snapshot='{}'");
      }),
    ).rejects.toThrow();
    expect(await load()).toEqual([{ snapshot: data }]);
    expect(
      (
        await db.query(
          "select fc_record(id,snapshot,'generate-analysis','test') saved from fc_simulations",
        )
      ).rows,
    ).toEqual([{ saved: true }]);
    await db.exec("update fc_simulations set snapshot=snapshot");
    expect((await db.query("select * from fc_insights")).rows).toEqual([]);
    expect((await db.query("select fc_hit() n")).rows).toEqual([{ n: 1 }]);
    await db.exec(`set app.uid='${b}'`);
    expect(await load()).toEqual([]);
    await expect(
      db.exec(
        `insert into fc_insights(simulation_id,kind,content) values('${id}','generate-analysis','test')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.query("insert into fc_simulations(owner_id,snapshot) values($1,$2)", [
        a,
        JSON.stringify(data),
      ]),
    ).rejects.toThrow();
    await db.exec(`delete from fc_simulations; set app.uid='${a}'`);
    expect(await load()).toHaveLength(1);
  } finally {
    await db.close();
  }
});
