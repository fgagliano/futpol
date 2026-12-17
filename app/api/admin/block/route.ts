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
        select id, total_rounds
        from public.championships
        where id = ${requestedChampId}
        limit 1
      `
    : await sql`
        select id, total_rounds
        from public.championships
        order by active desc, year desc, created_at desc
        limit 1
      `;

  if (!championship) {
    return NextResponse.json({ error: "Campeonato não encontrado" }, { status: 404 });
  }

  const maxRounds = Number(championship.total_rounds);

  if (!round || !Number.isInteger(round) || round < 1 || round > maxRounds) {
    return NextResponse.json(
      { error: `round inválida (1..${maxRounds})` },
      { status: 400 }
    );
  }

  if (!Array.isArray(games) || games.length < 1 || games.length > 30) {
    return NextResponse.json(
      { error: "Informe entre 1 e 30 jogos para a rodada." },
      { status: 400 }
    );
  }

  // Valida campos antes de gravar qualquer coisa
  for (const g of games) {
    if (!(g.kickoff_at ?? "").trim() || !(g.team1 ?? "").trim() || !(g.team2 ?? "").trim()) {
      return NextResponse.json({ error: "Há jogo com data/hora ou times vazios." }, { status: 400 });
    }
  }

  // Garante o bloco dentro deste campeonato
  const [block] = await sql`
    insert into public.blocks (championship_id, round)
    values (${championship.id}, ${round})
    on conflict (championship_id, round) do update set round = excluded.round
    returning id, round
  `;

  // Se a rodada já existia e o usuário removeu algum jogo da lista, apaga os que sobraram
  const keptIds = games.map((g) => (g.id ?? "").trim()).filter(Boolean);
  if (keptIds.length > 0) {
    await sql`
      delete from public.games
      where block_id = ${block.id}
        and not (id = any(${keptIds}::uuid[]))
    `;
  } else {
    await sql`
      delete from public.games
      where block_id = ${block.id}
    `;
  }

  for (const g of games) {
    const id = (g.id ?? "").trim();
    const kickoff = (g.kickoff_at ?? "").trim();
    const team1 = (g.team1 ?? "").trim();
    const team2 = (g.team2 ?? "").trim();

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