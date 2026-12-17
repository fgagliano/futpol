import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const body = (await req.json()) as {
    championshipId?: string;
    round: number;
    scores: { gameId: string; score1: number | null; score2: number | null }[];
  };

  const requestedChampId = (body?.championshipId ?? "").trim();
  const round = Number(body.round);
  const scores = Array.isArray(body.scores) ? body.scores : [];

  const [championship] = requestedChampId
    ? await sql`
        select id, total_rounds from public.championships where id = ${requestedChampId} limit 1
      `
    : await sql`
        select id, total_rounds from public.championships
        order by active desc, year desc, created_at desc
        limit 1
      `;

  if (!championship) {
    return NextResponse.json({ error: "Campeonato não encontrado" }, { status: 404 });
  }

  if (!round || round < 1 || round > championship.total_rounds) {
    return NextResponse.json({ error: "round inválido" }, { status: 400 });
  }
  if (!scores.length) {
    return NextResponse.json({ error: "scores vazio" }, { status: 400 });
  }

  const [block] = await sql`
    select id
    from public.blocks
    where championship_id = ${championship.id}
      and round = ${round}
    limit 1
  `;
  if (!block) {
    return NextResponse.json({ error: "Bloco/rodada não encontrado" }, { status: 404 });
  }

  for (const s of scores) {
    const gameId = (s.gameId || "").trim();
    if (!gameId) continue;

    const score1 =
      s.score1 === null || s.score1 === undefined || Number.isNaN(Number(s.score1))
        ? null
        : Number(s.score1);
    const score2 =
      s.score2 === null || s.score2 === undefined || Number.isNaN(Number(s.score2))
        ? null
        : Number(s.score2);

    await sql`
      update public.games
      set score1 = ${score1}, score2 = ${score2}
      where id = ${gameId}
        and block_id = ${block.id}
    `;
  }

  const res = NextResponse.json({ ok: true });
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}