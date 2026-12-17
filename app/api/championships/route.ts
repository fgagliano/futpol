import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
    const rows = await sql`
    select id, name, year, active, total_rounds, games_per_round, double_points_from
    from public.championships
    order by active desc, year desc, created_at desc
  `;

    const res = NextResponse.json({ championships: rows });
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
}

export async function POST(req: Request) {
    const body = await req.json();
    const id = (body?.id ?? "").trim();
    const name = (body?.name ?? "").trim();
    const year = Number(body?.year);
    const active = body?.active !== undefined ? Boolean(body.active) : true;
    const total_rounds = Number(body?.total_rounds) || 38;
    const games_per_round = Number(body?.games_per_round) || 5;
    const double_points_from =
        body?.double_points_from === null || body?.double_points_from === "" || body?.double_points_from === undefined
            ? null
            : Number(body.double_points_from);

    if (!name || !Number.isInteger(year) || year < 2000 || year > 2100) {
        return NextResponse.json({ error: "Nome ou ano inválido." }, { status: 400 });
    }

    if (total_rounds < 1 || games_per_round < 1) {
        return NextResponse.json(
            { error: "Total de rodadas e jogos por rodada devem ser maiores que zero." },
            { status: 400 }
        );
    }

    if (id) {
        const [updated] = await sql`
      update public.championships
         set name = ${name},
             year = ${year},
             active = ${active},
             total_rounds = ${total_rounds},
             games_per_round = ${games_per_round},
             double_points_from = ${double_points_from}
       where id = ${id}
       returning id, name, year, active, total_rounds, games_per_round, double_points_from
    `;
        return NextResponse.json({ ok: true, championship: updated });
    }

    const [created] = await sql`
    insert into public.championships (name, year, active, total_rounds, games_per_round, double_points_from)
    values (${name}, ${year}, ${active}, ${total_rounds}, ${games_per_round}, ${double_points_from})
    returning id, name, year, active, total_rounds, games_per_round, double_points_from
  `;

    return NextResponse.json({ ok: true, championship: created });
}