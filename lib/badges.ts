const TEAM_BADGES: Record<string, string> = {
    // Série A 2027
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

    // Baianão 2027
    "feira": "/escudos/feira-forte-svg-83032.svg",
    "feira forte": "/escudos/feira-forte-svg-83032.svg",
    "flu de feira": "/escudos/Fluminense_de_feira.svg",
    "fluminense de feira": "/escudos/Fluminense_de_feira.svg",
    "fluminense-ba": "/escudos/Fluminense_de_feira.svg",
    "galicia": "/escudos/galicia.svg",
    "jacuipense": "/escudos/Jacuipense.svg",
    "jequie": "/escudos/Jequié.svg",
    "juazeirense": "/escudos/sociedade-desportiva-juazeirense-svg-79065.svg",
    "porto": "/escudos/Porto-BA.svg",
    "porto-ba": "/escudos/Porto-BA.svg",
    "porto sport club": "/escudos/Porto-BA.svg",
    "ssa": "/escudos/ssa-svg.svg",
    "ssa fc": "/escudos/ssa-svg.svg",
};

const TEAM_SHORT: Record<string, string> = {
    // Série A 2027
    "athletico-pr": "CAP",
    "athletico": "CAP",
    "athletico paranaense": "CAP",
    "atletico paranaense": "CAP",
    "atletico-mg": "CAM",
    "atletico mineiro": "CAM",
    "bahia": "BAH",
    "bragantino": "RBB",
    "red bull bragantino": "RBB",
    "corinthians": "COR",
    "coritiba": "CFC",
    "cruzeiro": "CRU",
    "flamengo": "FLA",
    "fluminense": "FLU",
    "fortaleza": "FOR",
    "gremio": "GRE",
    "juventude": "JUV",
    "mirassol": "MIR",
    "novorizontino": "NOV",
    "gremio novorizontino": "NOV",
    "palmeiras": "PAL",
    "santos": "SAN",
    "sao paulo": "SAO",
    "sao-paulo": "SAO",
    "vasco": "VAS",
    "vasco da gama": "VAS",
    "vila nova": "VIL",
    "vilanova": "VIL",
    "vitoria": "VIT",

    // Baianão 2027
    "feira": "FFO",
    "feira forte": "FFO",
    "flu de feira": "FLF",
    "fluminense de feira": "FLF",
    "fluminense-ba": "FLF",
    "galicia": "GAL",
    "jacuipense": "JAC",
    "jequie": "JEQ",
    "juazeirense": "JUA",
    "porto": "POR",
    "porto-ba": "POR",
    "porto sport club": "POR",
    "ssa": "SSA",
    "ssa fc": "SSA",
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

export function getTeamShortName(teamName: string): string {
    if (!teamName) return "";
    const key = normalizeTeamName(teamName);
    return TEAM_SHORT[key] ?? teamName.slice(0, 3).toUpperCase();
}