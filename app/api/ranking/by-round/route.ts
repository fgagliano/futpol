import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { decryptChoice } from "@/lib/crypto";

type Choice = "TEAM1" | "DRAW" | "TEAM2";

function resultFromScore(score1: number, score2: number): Choice {
  if (score1 > score2) return "TEAM1";
  if (score2 > score1) return "TEAM2";
  return "DRAW";
}

function pointsForPick(real: Choice, pick: Choice): number {
  if (pick === real) return 3;
  if (real === "DRAW") return 0;
  const isOpposite =
    (real === "TEAM1" && pick === "TEAM2") || (real === "TEAM2" && pick === "TEAM1");
  return isOpposite ? -1 : 0;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const round = Number(url.searchParams.get("round") || "");
  const requestedChampId = (url.searchParams.get("championshipId") ?? "").trim();

  const [championship] = requestedChampId
    ? await sql`
        select id, total_rounds, double_points_from
        from public.championships
        where id = ${requestedChampId}
        limit 1
      `
    : await sql`
        select id, total_rounds, double_points_from
        from public.championships
        order by active desc, year desc, created_at desc
        limit 1
      `;

  if (!championship) {
    return NextResponse.json({ error: "campeonato não encontrado" }, { status: 404 });
  }

  if (!round || round < 1 || round > championship.total_rounds) {
    return NextResponse.json({ error: "round inválido" }, { status: 400 });
  }

  const [block] = await sql`
    select id, round
    from public.blocks
    where championship_id = ${championship.id}
      and round = ${round}
    limit 1
  `;

  if (!block) {
    return NextResponse.json({ error: "rodada não encontrada" }, { status: 404 });
  }

  const players = (await sql`
    select id, name
    from public.players
    where active = true
    order by name asc
  `) as any[];

  const games = (await sql`
    select id, kickoff_at, team1, team2, score1, score2
    from public.games
    where block_id = ${block.id}
    order by kickoff_at asc, team1 asc, team2 asc
  `) as any[];

  const picks = games.length
    ? ((await sql`
        select game_id, player_id, encrypted_choice
        from public.picks
        where game_id = any(${games.map((g) => g.id)})
      `) as any[])
    : [];

  const pickMap = new Map<string, string>();
  for (const p of picks) pickMap.set(`${p.game_id}|${p.player_id}`, p.encrypted_choice);

  const gameResults = new Map<string, Choice | null>();
  for (const g of games) {
    if (g.score1 === null || g.score2 === null) {
      gameResults.set(g.id, null);
    } else {
      gameResults.set(g.id, resultFromScore(Number(g.score1), Number(g.score2)));
    }
  }

  const totals = players.map((pl) => ({
    playerId: pl.id,
    name: pl.name,
    total: 0,
    perGame: games.map((g) => ({
      gameId: g.id,
      points: null as number | null,
      pickText: null as string | null,
    })),
  }));

  const byPlayer = new Map<string, (typeof totals)[number]>();
  for (const t of totals) byPlayer.set(t.playerId, t);

  const doubleFrom = championship.double_points_from
    ? Number(championship.double_points_from)
    : null;

  games.forEach((g, gi) => {
    const real = gameResults.get(g.id) ?? null;

    for (const pl of players) {
      const t = byPlayer.get(pl.id)!;
      const enc = pickMap.get(`${g.id}|${pl.id}`);

      if (!enc) {
        t.perGame[gi].points = null;
        continue;
      }

      let pick: Choice | null = null;
      try {
        pick = decryptChoice(enc) as Choice;
      } catch {
        pick = null;
      }

      if (!real || !pick) {
        t.perGame[gi].points = null;
        continue;
      }

      let pts = pointsForPick(real, pick);

      if (doubleFrom !== null && block.round >= doubleFrom) {
        pts = pts * 2;
      }

      t.perGame[gi].points = pts;
      t.total += pts;

      t.perGame[gi].pickText =
        pick === "TEAM1" ? g.team1 : pick === "TEAM2" ? g.team2 : "Empate";
    }
  });

  totals.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  return NextResponse.json({
    round: block.round,
    players: totals.map((t) => ({ name: t.name, total: t.total })),
    details: totals,
    games: games.map((g) => ({
      id: g.id,
      kickoff_at: g.kickoff_at,
      team1: g.team1,
      team2: g.team2,
      score1: g.score1,
      score2: g.score2,
      result: gameResults.get(g.id),
    })),
  });
}