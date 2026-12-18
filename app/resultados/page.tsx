"use client";

import { formatChampLabel } from "@/lib/season";
import { Fragment, useEffect, useMemo, useState } from "react";

type OneXTwo = "1" | "X" | "2";

type Championship = {
  id: string;
  name: string;
  year: number;
  active: boolean;
  total_rounds: number;
  games_per_round: number;
};

type Resp = {
  championship?: Championship;
  round: number;
  isRevealed: boolean;
  kickoffMin?: string | null;
  players: { id: string; name: string }[];
  games: {
    id: string;
    kickoff_at: string;
    team1: string;
    team2: string;
    score1: number | null;
    score2: number | null;
    gabarito: OneXTwo | null;
  }[];
  grid: { pick: OneXTwo | null; points: number | null }[][];
  totalsRound: { playerId: string; name: string; totalRound: number }[];
  overall: { playerId: string; name: string; totalOverall: number }[];
};

function fmtKickoff(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pillPts(pts: number | null) {
  if (pts === null) return "bg-slate-100 text-slate-600 ring-slate-200";
  if (pts > 0) return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  if (pts < 0) return "bg-rose-50 text-rose-700 ring-rose-100";
  return "bg-slate-100 text-slate-700 ring-slate-200";
}

function fmtPts(pts: number | null) {
  if (pts === null) return "—";
  if (pts > 0) return `+${pts}`;
  return String(pts);
}

function pickBadge(pick: OneXTwo | null) {
  if (!pick) return "bg-slate-100 text-slate-600 ring-slate-200";
  if (pick === "1") return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  if (pick === "2") return "bg-blue-50 text-blue-700 ring-blue-100";
  return "bg-amber-50 text-amber-800 ring-amber-100";
}

const NEUTRAL_BADGE = "bg-slate-100 text-slate-600 ring-slate-200";

export default function ResultadosPage() {
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [selectedChampId, setSelectedChampId] = useState<string>("");

  const [round, setRound] = useState(1);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const currentChamp = useMemo(
    () => championships.find((c) => c.id === selectedChampId) ?? null,
    [championships, selectedChampId]
  );

  const totalRounds = currentChamp?.total_rounds ?? 38;

  async function load(rnd: number, champId: string = selectedChampId) {
    if (!champId) return;
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(
        `/api/results/by-round?championshipId=${encodeURIComponent(champId)}&round=${rnd}&ts=${Date.now()}`,
        { cache: "no-store" }
      );
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || "Erro ao carregar");
        setData(null);
        return;
      }
      setData(j as Resp);
    } catch {
      setErr("Falha de rede");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function initForChampionship(champ: Championship) {
    try {
      const r = await fetch(
        `/api/admin/last-round?championshipId=${encodeURIComponent(champ.id)}&ts=${Date.now()}`,
        { cache: "no-store" }
      );
      const j = await r.json();
      const latest = Number(j?.lastRound ?? 1) || 1;
      setRound(latest);
      await load(latest, champ.id);
    } catch {
      setRound(1);
      await load(1, champ.id);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/championships?ts=${Date.now()}`, { cache: "no-store" });
        const j = await r.json();
        const list: Championship[] = j?.championships ?? [];
        setChampionships(list);

        const target = list.find((c) => c.active) ?? list[0] ?? null;
        if (target) {
          setSelectedChampId(target.id);
          await initForChampionship(target);
        }
      } catch {
        setErr("Erro ao carregar campeonatos.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overallMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of data?.overall || []) m.set(o.playerId, o.totalOverall);
    return m;
  }, [data]);

  const revealed = !!data?.isRevealed;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Resultados</h1>
            <p className="mt-1 text-sm text-slate-600">
              Gabarito + palpites + pontos por jogo (estilo sua planilha).
            </p>
          </div>

          <button
            type="button"
            onClick={() => (window.location.href = "/")}
            className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Home
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center min-w-0">
              {/* SELETOR DE CAMPEONATO */}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2 min-w-0">
                <div className="text-sm font-semibold text-slate-800 shrink-0">Campeonato</div>
                <select
                  value={selectedChampId}
                  onChange={async (e) => {
                    const id = e.target.value;
                    setSelectedChampId(id);
                    const found = championships.find((c) => c.id === id);
                    if (found) await initForChampionship(found);
                  }}
                  className="w-full min-w-0 max-w-full truncate rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {championships.map((c) => (
                    <option key={c.id} value={c.id}>
                      {formatChampLabel(c.name, c.year)} {c.active ? "" : "• Encerrado"}
                    </option>
                  ))}
                </select>
              </div>

              {/* SELETOR DE RODADA */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-sm font-semibold text-slate-800 shrink-0">Rodada</div>
                <select
                  value={round}
                  onChange={(e) => {
                    const rnd = Number(e.target.value);
                    setRound(rnd);
                    load(rnd);
                  }}
                  className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {Array.from({ length: totalRounds }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Rodada {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs text-slate-500">
              {loading
                ? "Carregando..."
                : data
                  ? `Rodada carregada: ${data.round} • ${revealed ? "revelada" : "ainda bloqueada"}`
                  : "—"}
            </div>
          </div>

          {!revealed && data && (
            <div className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">
              Palpites desta rodada ainda estão <b>bloqueados</b> (só revelam no kickoff do 1º jogo da rodada).
            </div>
          )}

          {err && (
            <div className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
              {err}
            </div>
          )}
        </div>

        {/* RESUMO DE JOGOS + GABARITO */}
        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Jogos da rodada</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              gabarito: 1 / X / 2
            </span>
          </div>

          <div className="mt-3 divide-y divide-slate-200">
            {(data?.games || []).map((g) => {
              const hasScore = g.score1 !== null && g.score2 !== null;
              return (
                <div key={g.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {g.team1} <span className="text-slate-400">x</span> {g.team2}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{fmtKickoff(g.kickoff_at)}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-xl bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800">
                        {hasScore ? `${g.score1} x ${g.score2}` : "—"}
                      </span>
                      <span
                        className={[
                          "rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                          g.gabarito
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                            : "bg-slate-100 text-slate-600 ring-slate-200",
                        ].join(" ")}
                      >
                        {g.gabarito ?? "—"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TABELA "EXCEL" (DESKTOP) */}
        <div className="mt-4 hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:block">
          <div className="overflow-x-auto">
            <table className="min-w-[980px] w-full border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-50">
                  <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                    Jogador
                  </th>

                  {(data?.games || []).map((g, idx) => (
                    <th
                      key={g.id}
                      className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200"
                    >
                      <div className="text-slate-800 font-semibold normal-case">
                        {idx + 1}. {g.team1} x {g.team2}
                      </div>
                      <div className="mt-1 text-[11px] font-medium text-slate-500">
                        {fmtKickoff(g.kickoff_at)}
                      </div>
                    </th>
                  ))}

                  <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                    Total
                    <br />
                    Rodada
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                    Acum.
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr className="bg-amber-50">
                  <td className="sticky left-0 z-10 bg-amber-50 px-4 py-3 text-sm font-extrabold text-slate-900 ring-1 ring-slate-200">
                    GABARITO
                  </td>

                  {(data?.games || []).map((g) => (
                    <td key={g.id} className="px-4 py-3 ring-1 ring-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">{g.gabarito ?? "—"}</span>
                        <span className="text-xs font-semibold text-slate-600">
                          {g.score1 !== null && g.score2 !== null ? `${g.score1}x${g.score2}` : ""}
                        </span>
                      </div>
                    </td>
                  ))}

                  <td className="px-4 py-3 text-center ring-1 ring-slate-200 text-sm font-semibold text-slate-700">
                    —
                  </td>
                  <td className="px-4 py-3 text-center ring-1 ring-slate-200 text-sm font-semibold text-slate-700">
                    —
                  </td>
                </tr>

                {(data?.players || []).map((pl, pi) => {
                  const rowPick = data?.grid?.[pi] || [];
                  const totalRoundCalc = rowPick.reduce((acc, c) => acc + (c.points ?? 0), 0) ?? 0;
                  const totalRoundShown: number | null = revealed ? totalRoundCalc : null;
                  const acum = overallMap.get(pl.id) ?? 0;

                  return (
                    <Fragment key={pl.id}>
                      <tr className="bg-white">
                        <td className="sticky left-0 z-10 bg-white px-4 py-3 ring-1 ring-slate-200">
                          <div className="text-sm font-bold text-slate-900">{pl.name}</div>
                          <div className="text-xs font-semibold text-slate-500">Palpite</div>
                        </td>

                        {(data?.games || []).map((g, gi) => {
                          const cell = rowPick[gi] || { pick: null, points: null };
                          return (
                            <td key={g.id} className="px-4 py-3 ring-1 ring-slate-200">
                              <span
                                className={[
                                  "inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                                  revealed ? pickBadge(cell.pick) : NEUTRAL_BADGE,
                                ].join(" ")}
                              >
                                {revealed ? (cell.pick ?? "—") : "—"}
                              </span>
                            </td>
                          );
                        })}

                        <td className="px-4 py-3 text-center ring-1 ring-slate-200">
                          <span
                            className={[
                              "rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                              revealed ? pillPts(totalRoundShown) : NEUTRAL_BADGE,
                            ].join(" ")}
                          >
                            {revealed ? fmtPts(totalRoundShown) : "—"}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-center ring-1 ring-slate-200">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                            {acum}
                          </span>
                        </td>
                      </tr>

                      <tr className="bg-slate-50">
                        <td className="sticky left-0 z-10 bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
                          <div className="text-xs font-semibold text-slate-500">Pontos</div>
                        </td>

                        {(data?.games || []).map((g, gi) => {
                          const cell = rowPick[gi] || { pick: null, points: null };
                          return (
                            <td key={g.id} className="px-4 py-3 ring-1 ring-slate-200">
                              <span
                                className={[
                                  "inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                                  revealed ? pillPts(cell.points) : NEUTRAL_BADGE,
                                ].join(" ")}
                              >
                                {revealed ? fmtPts(cell.points) : "—"}
                              </span>
                            </td>
                          );
                        })}

                        <td className="px-4 py-3 text-center ring-1 ring-slate-200">
                          <span
                            className={[
                              "rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                              revealed ? pillPts(totalRoundShown) : NEUTRAL_BADGE,
                            ].join(" ")}
                          >
                            {revealed ? fmtPts(totalRoundShown) : "—"}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-center ring-1 ring-slate-200 text-sm font-semibold text-slate-700">
                          —
                        </td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* MOBILE: cards por jogador */}
        <div className="mt-4 space-y-3 sm:hidden">
          {(data?.players || []).map((pl, pi) => {
            const row = data?.grid?.[pi] || [];
            const totalRoundCalc = row.reduce((acc, c) => acc + (c.points ?? 0), 0);
            const totalRoundShown: number | null = revealed ? totalRoundCalc : null;
            const acum = overallMap.get(pl.id) ?? 0;

            return (
              <div key={pl.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-base font-bold text-slate-900">{pl.name}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      Total rodada:{" "}
                      <span
                        className={[
                          "rounded-full px-2 py-0.5 text-xs font-bold ring-1",
                          revealed ? pillPts(totalRoundShown) : NEUTRAL_BADGE,
                        ].join(" ")}
                      >
                        {revealed ? fmtPts(totalRoundShown) : "—"}
                      </span>{" "}
                      — Acum.:{" "}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                        {acum}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {(data?.games || []).map((g, gi) => {
                    const cell = row[gi] || { pick: null, points: null };
                    return (
                      <div key={g.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                        <div className="text-xs font-semibold text-slate-700">
                          {gi + 1}. {g.team1} x {g.team2}
                          <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                            Gab: {g.gabarito ?? "—"} •{" "}
                            {g.score1 !== null && g.score2 !== null ? `${g.score1}x${g.score2}` : "sem placar"}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={[
                              "rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                              revealed ? pickBadge(cell.pick) : NEUTRAL_BADGE,
                            ].join(" ")}
                          >
                            {revealed ? (cell.pick ?? "—") : "—"}
                          </span>

                          <span
                            className={[
                              "rounded-full px-2.5 py-1 text-xs font-bold ring-1",
                              revealed ? pillPts(cell.points) : NEUTRAL_BADGE,
                            ].join(" ")}
                          >
                            {revealed ? fmtPts(cell.points) : "—"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* RANKINGS (FINAL) */}
        {data && revealed && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Ranking da Rodada</h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  Rodada {data.round}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {data.totalsRound.map((r, idx) => (
                  <div key={r.playerId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-center text-sm font-extrabold text-slate-700">{idx + 1}º</span>
                      <span className="text-sm font-bold text-slate-900">{r.name}</span>
                    </div>

                    <span className={["rounded-full px-2.5 py-1 text-xs font-bold ring-1", pillPts(r.totalRound)].join(" ")}>
                      {fmtPts(r.totalRound)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Ranking Acumulado</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  Geral
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {data.overall.map((r, idx) => (
                  <div key={r.playerId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-center text-sm font-extrabold text-slate-700">{idx + 1}º</span>
                      <span className="text-sm font-bold text-slate-900">{r.name}</span>
                    </div>

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                      {r.totalOverall}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}