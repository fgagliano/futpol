const TEAM_BADGES: Record<string, string> = {
    "athletico-pr": "/escudos/Athletico-PR.svg",
    "athletico": "/escudos/Athletico-PR.svg",
    "athletico paranaense": "/escudos/Athletico-PR.svg",
    "atletico paranaense": "/escudos/Athletico-PR.svg",
    "atletico-mg": "/escudos/atletico-mg.svg",
    "atletico mineiro": "/escudos/atletico-mg.svg",
    "bahia": "/escudos/bahia.svg",
    "bragantino": "/escudos/bragantino.svg",
    "red bull bragantino": "/escudos/bragantino.svg",
    "corinthians": "/escudos/Corinthians_2024_Q4ahot4.svg",
    "coritiba": "/escudos/coritiba.svg",
    "cruzeiro": "/escudos/cruzeiro_2021.svg",
    "flamengo": "/escudos/Flamengo-2018.svg",
    "fluminense": "/escudos/fluminense.svg",
    "fortaleza": "/escudos/Fortaleza_2021_1.svg",
    "gremio": "/escudos/gremio.svg",
    "juventude": "/escudos/Juventude-2021-01.svg",
    "mirassol": "/escudos/MIrassol.svg",
    "novorizontino": "/escudos/Novohorizontino.svg",
    "gremio novorizontino": "/escudos/Novohorizontino.svg",
    "palmeiras": "/escudos/Palmeiras.svg",
    "santos": "/escudos/santos.svg",
    "sao paulo": "/escudos/sao-paulo.svg",
    "sao-paulo": "/escudos/sao-paulo.svg",
    "vasco": "/escudos/vasco_SVG.svg",
    "vasco da gama": "/escudos/vasco_SVG.svg",
    "vila nova": "/escudos/vilanova.svg",
    "vilanova": "/escudos/vilanova.svg",
    "vitoria": "/escudos/Vitoria_2025.svg",
};

function normalizeTeamName(name: string): string {
    return name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

export function getTeamBadge(teamName: string): string | null {
    if (!teamName) return null;
    const key = normalizeTeamName(teamName);
    return TEAM_BADGES[key] ?? null;
}