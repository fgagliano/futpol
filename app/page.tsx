"use client";

import { formatChampLabel } from "@/lib/season";
import { useEffect, useMemo, useState } from "react";

type Cell = { status: "MISSING" | "SENT" | "REVEALED"; text: string | null };

type Championship = {
  id: string;
  name: string;
  year: number;
  active: boolean;
  total_rounds: number;
  games_per_round: number;
};

type ApiResp = {
  championship?: Championship | null;
  block: { id: string; round: number; kickoffMin: string | null } | null;
  players: { id: string; name: string }[];
  games: {
    id: string;
    kickoff_at: string;
    team1: string;
    team2: string;
    score1: number | null;
    score2: number | null;
  }[];
  isRevealed: boolean;
  grid: Cell[][];
};

const STORAGE_KEY = "futpol_selected_champ_id";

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

function Dot({ kind }: { kind: "red" | "green" }) {
  return (
    <span
      className={[
        "inline-block h-4 w-4 rounded-full ring-2 ring-white shadow-sm",
        kind === "green" ? "bg-emerald-500" : "bg-rose-500",
      ].join(" ")}
    />
  );
}

function Badge({ revealed }: { revealed: boolean }) {
  return revealed ? (
    <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-100">
      REVELADO
    </span>
  ) : (
    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
      ABERTO
    </span>
  );
}

export default function HomePage() {
  const [activeChamps, setActiveChamps] = useState<Championship[]>([]);
  const [selectedChampId, setSelectedChampId] = useState<string>("");

  const [data, setData] = useState<ApiResp | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(champId?: string) {
    setLoading(true);
    setErr(null);
    try {
      const query = champId ? `?championshipId=${encodeURIComponent(champId)}` : "";
      const r = await fetch(`/api/block/current${query}`, { cache: "no-store" });
      const j = (await r.json()) as ApiResp;
      setData(j);
      if (!champId && j.championship?.id) {
        setSelectedChampId(j.championship.id);
        localStorage.setItem(STORAGE_KEY, j.championship.id);
      }
    } catch {
      setErr("Falha ao carregar /api/block/current");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/championships", { cache: "no-store" });
        const j = await r.json();
        const all: Championship[] = j?.championships ?? [];
        const actives = all.filter((c) => c.active);
        setActiveChamps(actives);

        const savedId = localStorage.getItem(STORAGE_KEY) || "";
        const validSaved = actives.find((c) => c.id === savedId);
        const firstId = validSaved?.id ?? actives[0]?.id ?? all[0]?.id ?? "";

        if (firstId) {
          setSelectedChampId(firstId);
          localStorage.setItem(STORAGE_KEY, firstId);
        }
        await load(firstId || undefined);
      } catch {
        await load();
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedChampId) return;
    const t = setInterval(() => load(selectedChampId), 30_000);
    return () => clearInterval(t);
  }, [selectedChampId]);

  const title = useMemo(() => {
    const champLabel = data?.championship ? formatChampLabel(data.championship.name, data.championship.year) : "FutPol";
    if (!data?.block) return champLabel;
    return `${champLabel} — Rodada ${data.block.round}`;
  }, [data?.championship, data?.block]);

  const hasBlock = !!data?.block;
  const hasGames = (data?.games?.length || 0) > 0;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          const pass = prompt("");
          if (pass === "10") window.location.href = "/admin/games";
        }}
        className="fixed right-3 top-3 z-50 select-none text-xl opacity-30 hover:opacity-80"
        aria-label="."
        title="."
      >
        🧩
      </a>

      {/* SELETOR DE CAMPEONATOS ATIVOS SIMULTÂNEOS */}
      {activeChamps.length > 1 && (
        <div className="mx-auto mb-4 flex max-w-6xl flex-wrap gap-2">
          {activeChamps.map((c) => {
            const isSelected = c.id === selectedChampId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedChampId(c.id);
                  localStorage.setItem(STORAGE_KEY, c.id);
                  load(c.id);
                }}
                className={[
                  "rounded-2xl px-4 py-2 text-sm font-bold transition shadow-sm ring-1",
                  isSelected
                    ? "bg-slate-900 text-white ring-slate-900"
                    : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                {formatChampLabel(c.name, c.year)}
              </button>
            );
          })}
        </div>
      )}

      {/* AÇÕES PRINCIPAIS (TOPO) */}
      <div className="mx-auto mb-4 grid max-w-6xl grid-cols-1 gap-3 sm:grid-cols-2">
        <a
          href="/palpitar"
          className="group rounded-2xl bg-emerald-600 p-6 text-center shadow-sm ring-1 ring-emerald-600 transition hover:bg-emerald-700"
        >
          <div className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Dê seus Palpites
          </div>
        </a>

        <a
          href="/resultados"
          className="group rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200 transition hover:bg-blue-50 hover:ring-blue-200"
        >
          <div className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl group-hover:text-blue-800">
            Confira o Extrato da Rodada
          </div>
        </a>
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Antes do kickoff do primeiro jogo, você só vê se o palpite foi enviado (🔴/🟢). No kickoff, revela.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          {loading && <p className="text-sm text-slate-600">Carregando…</p>}
          {err && <p className="text-sm text-rose-600">{err}</p>}

          {!loading && !err && data && (
            <>
              {!hasBlock ? (
                <p className="text-sm text-slate-700">
                  Nenhum bloco cadastrado ainda para este campeonato. Use a tela Admin para lançar a rodada e os jogos.
                </p>
              ) : !hasGames ? (
                <p className="text-sm text-slate-700">Bloco existe, mas não há jogos cadastrados nele.</p>
              ) : (
                <>
                  {/* ===== MOBILE: cards ===== */}
                  <div className="space-y-3 sm:hidden">
                    {data.games.map((g, rowIdx) => (
                      <div key={g.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {g.team1} <span className="text-slate-400">x</span> {g.team2}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">{fmtKickoff(g.kickoff_at)}</div>
                          </div>

                          <Badge revealed={data.isRevealed} />
                        </div>

                        <div className="mt-3 overflow-hidden rounded-xl border border-slate-100">
                          {data.players.map((p, colIdx) => {
                            const cell = data.grid?.[rowIdx]?.[colIdx];
                            const status = cell?.status ?? "MISSING";

                            return (
                              <div
                                key={p.id}
                                className="flex items-center justify-between px-3 py-2 odd:bg-white even:bg-slate-50"
                              >
                                <div className="text-sm font-medium text-slate-800">{p.name}</div>

                                {!data.isRevealed ? (
                                  <div title={status === "SENT" ? "Palpite enviado" : "Sem palpite"}>
                                    {status === "SENT" ? <Dot kind="green" /> : <Dot kind="red" />}
                                  </div>
                                ) : (
                                  <div className="text-sm font-semibold text-slate-900">
                                    {cell?.text ?? "—"}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="pt-1 text-xs text-slate-500">
                      <span className="font-semibold">Status:</span>{" "}
                      <span className="inline-flex items-center gap-1">
                        <Dot kind="green" /> enviado
                      </span>{" "}
                      <span className="mx-2">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Dot kind="red" /> pendente
                      </span>
                    </div>
                  </div>

                  {/* ===== DESKTOP: tabela ===== */}
                  <div className="hidden sm:block">
                    <div className="-mx-4 sm:mx-0 overflow-x-auto">
                      <table className="min-w-[900px] w-full border-separate border-spacing-0">
                        <thead>
                          <tr>
                            <th className="sticky left-0 z-10 bg-white px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                              Jogo (data/hora)
                            </th>
                            {data.players.map((p) => (
                              <th
                                key={p.id}
                                className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200"
                              >
                                {p.name}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody>
                          {data.games.map((g, rowIdx) => (
                            <tr key={g.id} className={rowIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                              <td className="sticky left-0 z-10 bg-white px-3 py-3 text-sm text-slate-900 ring-1 ring-slate-200">
                                <div className="font-semibold">
                                  {g.team1} <span className="text-slate-400">x</span> {g.team2}
                                </div>
                                <div className="mt-1 text-xs text-slate-500">{fmtKickoff(g.kickoff_at)}</div>
                              </td>

                              {data.players.map((p, colIdx) => {
                                const cell = data.grid?.[rowIdx]?.[colIdx];
                                const status = cell?.status ?? "MISSING";

                                if (!data.isRevealed) {
                                  return (
                                    <td
                                      key={p.id}
                                      className="px-3 py-3 text-center ring-1 ring-slate-200"
                                      title={status === "SENT" ? "Palpite enviado" : "Sem palpite"}
                                    >
                                      {status === "SENT" ? <Dot kind="green" /> : <Dot kind="red" />}
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={p.id}
                                    className="px-3 py-3 text-center text-sm font-medium text-slate-900 ring-1 ring-slate-200"
                                  >
                                    {cell?.text ?? "—"}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-3 text-xs text-slate-500">
                      <span className="font-semibold">Status:</span>{" "}
                      <span className="inline-flex items-center gap-1">
                        <Dot kind="green" /> enviado
                      </span>{" "}
                      <span className="mx-2">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Dot kind="red" /> pendente
                      </span>
                      <span className="mx-2">•</span>
                      <span>revela automaticamente no kickoff do 1º jogo do bloco</span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}