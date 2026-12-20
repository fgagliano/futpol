"use client";

import { getTeamBadge, getTeamShortName } from "@/lib/badges";
import { formatChampLabel } from "@/lib/season";
import { useEffect, useState } from "react";

type Choice = "TEAM1" | "DRAW" | "TEAM2";

type Championship = {
  id: string;
  name: string;
  year: number;
  active: boolean;
};

type ApiResp = {
  championship?: Championship | null;
  block: { id: string; round: number; kickoffMin: string | null } | null;
  players: { id: string; name: string }[];
  games: { id: string; kickoff_at: string; team1: string; team2: string }[];
  isRevealed: boolean;
  grid: any[][];
};

type MeResp = { ok: boolean; player?: { id: string; name: string } };

const STORAGE_KEY = "futpol_selected_champ_id";

function fmt(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function TeamBadge({ team, size = 20 }: { team: string; size?: number }) {
  const src = getTeamBadge(team);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={team}
      width={size}
      height={size}
      className="inline-block shrink-0 object-contain"
    />
  );
}

export default function PalpitarPage() {
  const [activeChamps, setActiveChamps] = useState<Championship[]>([]);
  const [selectedChampId, setSelectedChampId] = useState<string>("");

  const [data, setData] = useState<ApiResp | null>(null);
  const [me, setMe] = useState<{ id: string; name: string } | null>(null);
  const [saved, setSaved] = useState<Record<string, Choice>>({});

  const [msg, setMsg] = useState<string | null>(null);
  const [msgKind, setMsgKind] = useState<"ok" | "err" | null>(null);

  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function load(champId?: string) {
    const query = champId ? `?championshipId=${encodeURIComponent(champId)}` : "";
    const r = await fetch(`/api/block/current${query}`, { cache: "no-store" });
    const j = await r.json();
    setData(j);
    if (!champId && j?.championship?.id) {
      setSelectedChampId(j.championship.id);
      localStorage.setItem(STORAGE_KEY, j.championship.id);
    }
  }

  async function loadMe() {
    const r = await fetch("/api/auth/me", { cache: "no-store" });
    const j = (await r.json()) as MeResp;
    if (!r.ok || !j?.ok || !j.player) {
      setMe(null);
      return;
    }
    setMe(j.player);
  }

  async function loadSaved() {
    const r = await fetch(`/api/pick/get`, { cache: "no-store" });
    const j = await r.json();
    setSaved(j?.picks || {});
  }

  useEffect(() => {
    (async () => {
      await loadMe();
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
      await loadSaved();
    })();
  }, []);

  async function sendPick(gameId: string, choice: Choice) {
    if (!me?.id) {
      setMsg("Você não está logado.");
      setMsgKind("err");
      return;
    }

    if (data?.isRevealed) {
      setMsg("Palpites travados (kickoff do bloco já iniciou).");
      setMsgKind("err");
      return;
    }

    setMsg(null);
    setMsgKind(null);

    const key = `${gameId}:${choice}`;
    setBusyKey(key);

    try {
      const r = await fetch("/api/pick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, choice }),
      });

      const j = await r.json();
      if (!r.ok) {
        setMsg(j?.error || "Erro ao enviar palpite");
        setMsgKind("err");
        return;
      }

      setSaved((prev) => ({ ...prev, [gameId]: choice }));
      setMsg("✅ Palpite salvo.");
      setMsgKind("ok");

      await load(selectedChampId || undefined);
    } finally {
      setBusyKey(null);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Palpitar
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Envie seus palpites do bloco atual.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              Home
            </a>

            {me && (
              <button
                onClick={logout}
                className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Sair
              </button>
            )}
          </div>
        </div>

        {/* SELETOR DE CAMPEONATOS ATIVOS SIMULTÂNEOS */}
        {activeChamps.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {activeChamps.map((c) => {
              const isSelected = c.id === selectedChampId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedChampId(c.id);
                    localStorage.setItem(STORAGE_KEY, c.id);
                    setMsg(null);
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

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-700">Jogador</div>
              <div className="mt-1 text-base font-extrabold text-slate-900">
                {me ? me.name : "—"}
              </div>
            </div>

            {data?.block && <Badge revealed={!!data.isRevealed} />}
          </div>

          {data?.championship && (
            <div className="mt-3 text-xs text-slate-500">
              Campeonato:{" "}
              <span className="font-semibold text-slate-700">
                {formatChampLabel(data.championship.name, data.championship.year)}
              </span>
              {data?.block && (
                <>
                  {" "}• Rodada{" "}
                  <span className="font-semibold text-slate-700">
                    {data.block.round}
                  </span>{" "}
                  — {data.isRevealed ? "Revelado" : "Aberto para palpites"}
                </>
              )}
            </div>
          )}

          {msg && (
            <div
              className={[
                "mt-3 rounded-xl px-3 py-2 text-sm ring-1",
                msgKind === "ok"
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-100"
                  : "bg-rose-50 text-rose-700 ring-rose-100",
              ].join(" ")}
            >
              {msg}
            </div>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {data?.games?.map((g) => {
            const current = saved[g.id];

            return (
              <div
                key={g.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <span>{g.team1}</span>
                      <TeamBadge team={g.team1} size={20} />
                      <span className="text-slate-400">x</span>
                      <TeamBadge team={g.team2} size={20} />
                      <span>{g.team2}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {fmt(g.kickoff_at)}
                    </div>

                    {current ? (
                      <div className="mt-1 text-xs font-semibold text-emerald-700">
                        ✅ Salvo
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-slate-400">Pendente</div>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => sendPick(g.id, "TEAM1")}
                    disabled={busyKey !== null || !!data?.isRevealed}
                    className={[
                      "flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-3 py-2 text-sm font-semibold border transition active:scale-[0.99]",
                      current === "TEAM1"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-900 border-slate-300 hover:bg-slate-50",
                      busyKey !== null || !!data?.isRevealed
                        ? "opacity-70 cursor-not-allowed"
                        : "",
                    ].join(" ")}
                  >
                    {busyKey === `${g.id}:TEAM1` ? (
                      "Salvando…"
                    ) : (
                      <>
                        <TeamBadge team={g.team1} size={18} />
                        <span className="sm:hidden">
                          {getTeamShortName(g.team1)}
                        </span>
                        <span className="hidden sm:inline truncate">
                          {g.team1}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => sendPick(g.id, "DRAW")}
                    disabled={busyKey !== null || !!data?.isRevealed}
                    className={[
                      "rounded-xl px-2 sm:px-3 py-2 text-sm font-semibold border transition active:scale-[0.99]",
                      current === "DRAW"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-900 border-slate-300 hover:bg-slate-50",
                      busyKey !== null || !!data?.isRevealed
                        ? "opacity-70 cursor-not-allowed"
                        : "",
                    ].join(" ")}
                  >
                    {busyKey === `${g.id}:DRAW` ? "Salvando…" : "Empate"}
                  </button>

                  <button
                    onClick={() => sendPick(g.id, "TEAM2")}
                    disabled={busyKey !== null || !!data?.isRevealed}
                    className={[
                      "flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-3 py-2 text-sm font-semibold border transition active:scale-[0.99]",
                      current === "TEAM2"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-900 border-slate-300 hover:bg-slate-50",
                      busyKey !== null || !!data?.isRevealed
                        ? "opacity-70 cursor-not-allowed"
                        : "",
                    ].join(" ")}
                  >
                    {busyKey === `${g.id}:TEAM2` ? (
                      "Salvando…"
                    ) : (
                      <>
                        <TeamBadge team={g.team2} size={18} />
                        <span className="sm:hidden">
                          {getTeamShortName(g.team2)}
                        </span>
                        <span className="hidden sm:inline truncate">
                          {g.team2}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {data?.isRevealed && (
                  <div className="mt-3 text-xs text-amber-700">
                    Palpites travados (kickoff do bloco já iniciou).
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 text-xs text-slate-500">
          Dica: abra a Home para ver as bolinhas mudando para 🟢 conforme envia.
        </div>
      </div>
    </main>
  );
}