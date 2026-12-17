import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

type GameInput = {
  id?: string | null;
  kickoff_at: string;
  team1: string;
  team2: string;
};

export async function POST(req: Request) {
  const body = (await req.json()) as {
    championshipId?: string;
    round: number;
    games: GameInput[];
  };

  const requestedChampId = (body?.championshipId ?? "").trim();
  const round = body?.round;
  const games = body?.games;

  const [championship] = requestedChampId
    ? await sql`
        select id, total_rounds, games_per_round
        from public.championships
        where id = ${requestedChampId}
        limit 1
      `
    : await sql`
        select id, total_rounds, games_per_round
        from public.championships
        order by active desc, year desc, created_at desc
        limit 1
      `;

  if (!championship) {
    return NextResponse.json({ error: "Campeonato não encontrado" }, { status: 404 });
  }

  const maxRounds = Number(championship.total_rounds);
  const expectedGames = Number(championship.games_per_round);

  if (!round || !Number.isInteger(round) || round < 1 || round > maxRounds) {
    return NextResponse.json(
      { error: `round inválida (1..${maxRounds})` },
      { status: 400 }
    );
  }

  if (!Array.isArray(games) || games.length !== expectedGames) {
    return NextResponse.json(
      { error: `Informe exatamente ${expectedGames} jogos` },
      { status: 400 }
    );
  }

  // garante o bloco dentro deste campeonato
  const [block] = await sql`
    insert into public.blocks (championship_id, round)
    values (${championship.id}, ${round})
    on conflict (championship_id, round) do update set round = excluded.round
    returning id, round
  `;

  // Se a rodada já existe (tem jogos), exige que venham todos os IDs
  const [cnt] = await sql`
    select count(*)::int as n
    from public.games
    where block_id = ${block.id}
  `;
  const existingCount = cnt?.n ?? 0;

  if (existingCount > 0) {
    const ids = games.map((g) => (g.id ?? "").trim()).filter(Boolean);
    if (ids.length !== existingCount) {
      return NextResponse.json(
        { error: `Rodada já existe. Para editar, envie os ${existingCount} IDs.` },
        { status: 400 }
      );
    }
  }

  for (const g of games) {
    const id = (g.id ?? "").trim();
    const kickoff = (g.kickoff_at ?? "").trim();
    const team1 = (g.team1 ?? "").trim();
    const team2 = (g.team2 ?? "").trim();

    if (!kickoff || !team1 || !team2) {
      return NextResponse.json({ error: "Jogo com campos vazios" }, { status: 400 });
    }

    if (id) {
      const updated = await sql`
        update public.games
           set kickoff_at = ${kickoff},
               team1 = ${team1},
               team2 = ${team2}
         where id = ${id}
           and block_id = ${block.id}
         returning id
      `;

      if (!updated || updated.length === 0) {
        return NextResponse.json(
          { error: "ID inválido para esta rodada (block). Não salvei para evitar duplicação." },
          { status: 400 }
        );
      }
    } else {
      await sql`
        insert into public.games (block_id, kickoff_at, team1, team2)
        values (${block.id}, ${kickoff}, ${team1}, ${team2})
      `;
    }
  }

  return NextResponse.json({ ok: true, block });
}