import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const requestedChampId = (url.searchParams.get("championshipId") ?? "").trim();

    const [championship] = requestedChampId
      ? await sql`
          select id from public.championships where id = ${requestedChampId} limit 1
        `
      : await sql`
          select id from public.championships
          order by active desc, year desc, created_at desc
          limit 1
        `;

    if (!championship) {
      return NextResponse.json(
        { lastRound: 1 },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const rows = await sql<{ last_round: number | null }[]>`
      select max(b.round)::int as last_round
      from public.blocks b
      where b.championship_id = ${championship.id}
        and exists (
          select 1
          from public.games g
          where g.block_id = b.id
        )
    `;

    const last = rows?.[0]?.last_round ?? null;

    return NextResponse.json(
      { lastRound: last ?? 1 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { lastRound: 1 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}