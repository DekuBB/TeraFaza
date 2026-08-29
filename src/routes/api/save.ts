import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { auth } from "@/lib/auth/server";

export const Route = createFileRoute("/api/save")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const sql = await getSql();
          const session = await auth.api.getSession({ headers: request.headers });
          const userId = session?.user?.id;
          const url = new URL(request.url);
          const queryId = url.searchParams.get("id");

          let rows: any[] = [];
          if (userId) {
            rows = await sql`
              SELECT * FROM player_saves 
              WHERE user_id = ${userId} 
              ORDER BY updated_at DESC 
              LIMIT 1
            `;
          } else if (queryId) {
            rows = await sql`
              SELECT * FROM player_saves 
              WHERE id = ${queryId} 
              ORDER BY updated_at DESC 
              LIMIT 1
            `;
          }

          if (!rows || rows.length === 0) {
            return new Response(JSON.stringify({ save: null }), {
              headers: { "Content-Type": "application/json" },
            });
          }

          const r = rows[0];
          return new Response(
            JSON.stringify({
              save: {
                version: 1,
                seed: r.seed,
                px: r.px,
                py: r.py,
                hp: r.hp,
                maxHp: r.max_hp,
                selected: r.selected,
                hotbar: typeof r.hotbar === "string" ? JSON.parse(r.hotbar) : r.hotbar,
                bag: typeof r.bag === "string" ? JSON.parse(r.bag) : r.bag,
                time: r.time,
                hasWorkbench: r.has_workbench,
                hasFurnace: r.has_furnace,
                bossDefeated: r.boss_defeated,
                fg: typeof r.fg === "string" ? JSON.parse(r.fg) : r.fg ?? {},
                bg: typeof r.bg === "string" ? JSON.parse(r.bg) : r.bg ?? {},
                updatedAt: r.updated_at,
              },
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        } catch (error: any) {
          console.error("[api/save] GET error:", error);
          return new Response(JSON.stringify({ error: error.message || "Failed to load save" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },

      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { save, clientId } = body;
          if (!save || !save.seed) {
            return new Response(JSON.stringify({ error: "Invalid save payload" }), {
              status: 400,
              headers: { "Content-Type": "application/json" },
            });
          }

          const sql = await getSql();
          const session = await auth.api.getSession({ headers: request.headers });
          const userId = session?.user?.id ?? null;
          const saveId = userId ? `user_${userId}` : `client_${clientId || "guest"}_${save.seed}`;

          const hotbarJson = JSON.stringify(save.hotbar || []);
          const bagJson = JSON.stringify(save.bag || []);
          const fgJson = JSON.stringify(save.fg || {});
          const bgJson = JSON.stringify(save.bg || {});

          await sql`
            INSERT INTO player_saves (
              id, user_id, seed, px, py, hp, max_hp, selected, 
              hotbar, bag, time, has_workbench, has_furnace, 
              boss_defeated, fg, bg, updated_at
            ) VALUES (
              ${saveId},
              ${userId},
              ${save.seed},
              ${save.px},
              ${save.py},
              ${save.hp},
              ${save.maxHp},
              ${save.selected ?? 0},
              ${hotbarJson}::jsonb,
              ${bagJson}::jsonb,
              ${save.time ?? 0},
              ${Boolean(save.hasWorkbench)},
              ${Boolean(save.hasFurnace)},
              ${Boolean(save.bossDefeated)},
              ${fgJson}::jsonb,
              ${bgJson}::jsonb,
              NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
              seed = EXCLUDED.seed,
              user_id = EXCLUDED.user_id,
              px = EXCLUDED.px,
              py = EXCLUDED.py,
              hp = EXCLUDED.hp,
              max_hp = EXCLUDED.max_hp,
              selected = EXCLUDED.selected,
              hotbar = EXCLUDED.hotbar,
              bag = EXCLUDED.bag,
              time = EXCLUDED.time,
              has_workbench = EXCLUDED.has_workbench,
              has_furnace = EXCLUDED.has_furnace,
              boss_defeated = EXCLUDED.boss_defeated,
              fg = EXCLUDED.fg,
              bg = EXCLUDED.bg,
              updated_at = NOW()
          `;

          return new Response(JSON.stringify({ success: true, savedAt: new Date().toISOString() }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (error: any) {
          console.error("[api/save] POST error:", error);
          return new Response(JSON.stringify({ error: error.message || "Failed to persist save" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
