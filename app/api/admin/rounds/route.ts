import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const requestedChampId = (url.searchParams.get("championshipId") ?? "").trim();

  const [championship] = requestedChampId
    ? await sql`select id from public.championships where id = ${requestedChampId} limit 1`
    : await sql`
        select id from public.championships
        order by active desc, year desc, created_at desc
        limit 1
      `;

  if (!championship) {
    return NextResponse.json({ rounds: [] });
  }

  const rows = await sql`
    select round
    from public.blocks
    where championship_id = ${championship.id}
    order by round asc
  `;

  return NextResponse.json({
    rounds: (rows as any[]).map((r) => Number(r.round)),
  });
}