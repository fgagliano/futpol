const BIANNUAL_KEYWORDS = [
    "premier",
    "la liga",
    "laliga",
    "bundesliga",
    "serie a italia",
    "italiano",
    "ligue 1",
    "frances",
    "francês",
    "champions",
    "europa league",
    "conference",
    "portugues",
    "português",
    "liga portugal",
];

export function formatChampLabel(name: string, year: number): string {
    const lower = name.toLowerCase();
    const isBiannual = BIANNUAL_KEYWORDS.some((kw) => lower.includes(kw));
    const season = isBiannual ? `${year}/${year + 1}` : `${year}`;
    return `${name} (${season})`;
}