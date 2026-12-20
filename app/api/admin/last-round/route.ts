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

    // 1) Maior rodada já iniciada (kickoff <= now) ou que já tenha algum placar lançado
    const startedRows = await sql<{ target_round: number | null }[]>`
      select max(b.round)::int as target_round
      from public.blocks b
      join public.games g on g.block_id = b.id
      where b.championship_id = ${championship.id}
      group by b.id, b.round
      having min(g.kickoff_at) <= now()
          or count(g.score1) > 0
      order by b.round desc
      limit 1
    `;

    if (startedRows?.[0]?.target_round) {
      return NextResponse.json(
        { lastRound: startedRows[0].target_round },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // 2) Fallback (campeonato ainda não começou): abre na menor rodada cadastrada (ex.: Rodada 1)
    const firstRows = await sql<{ first_round: number | null }[]>`
      select min(b.round)::int as first_round
      from public.blocks b
      where b.championship_id = ${championship.id}
        and exists (
          select 1
          from public.games g
          where g.block_id = b.id
        )
    `;

    return NextResponse.json(
      { lastRound: firstRows?.[0]?.first_round ?? 1 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { lastRound: 1 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}