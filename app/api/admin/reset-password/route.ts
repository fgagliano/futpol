import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => null);
        const playerId = String(body?.playerId || "").trim();

        if (!playerId) {
            return NextResponse.json({ error: "Selecione um jogador." }, { status: 400 });
        }

        const [updated] = await sql`
      update public.players
      set password_hash = null
      where id = ${playerId}
      returning id, name
    `;

        if (!updated) {
            return NextResponse.json({ error: "Jogador não encontrado." }, { status: 404 });
        }

        return NextResponse.json({ ok: true, player: updated });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Erro ao resetar senha", detail: String(e?.message || e) },
            { status: 500 }
        );
    }
}