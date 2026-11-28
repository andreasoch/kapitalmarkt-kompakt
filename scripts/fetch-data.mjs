// Holt alle Marktdaten und schreibt site/data.json.
// Läuft in GitHub Actions (Node 20+). Ohne API-Schlüssel.
// FRED blockiert Abrufe von GitHub-Servern derzeit oft (Stand 28.11.2026); dann bleiben die Kreditspreads ausgeblendet.
// Schlägt eine Quelle fehl, wird der letzte veröffentlichte Stand dieser Quelle weiterverwendet.
import { writeFile, mkdir } from "node:fs/promises";

const SYMS_A = ["^GDAXI","^MDAXI","^STOXX50E","^STOXX","^FCHI","^FTSE","^SSMI","^GSPC","^NDX","^N225","^HSI","URTH","EEM","^VIX"];
const SYMS_B = ["^IRX","^FVX","^TNX","^TYX","IEAC.L","LQD","HYG","EURUSD=X","EURCHF=X","EURGBP=X","EURJPY=X","EURCNY=X","DX-Y.NYB","GC=F","SI=F","BZ=F","TTF=F","HG=F"];
const spark = (host, s) => `https://${host}/v7/finance/spark?symbols=${s.map(encodeURIComponent).join(",")}&range=1mo&interval=1d`;
const cosd = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);

const SOURCES = {
  ya: [spark("query1.finance.yahoo.com", SYMS_A), spark("query2.finance.yahoo.com", SYMS_A)],
  yb: [spark("query1.finance.yahoo.com", SYMS_B), spark("query2.finance.yahoo.com", SYMS_B)],
  yc: ["https://data-api.ecb.europa.eu/service/data/YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_3M+SR_1Y+SR_2Y+SR_5Y+SR_10Y+SR_20Y+SR_30Y?lastNObservations=25&format=csvdata&detail=dataonly"],
  dfr: ["https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=2&format=csvdata&detail=dataonly"],
  hyeu: [`https://fred.stlouisfed.org/graph/fredgraph.csv?id=BAMLHE00EHYIOAS&cosd=${cosd}`],
  hyus: [`https://fred.stlouisfed.org/graph/fredgraph.csv?id=BAMLH0A0HYM2&cosd=${cosd}`],
  news: ["https://www.tagesschau.de/wirtschaft/finanzen/index~rss2.xml"]
};
const HEADERS = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept": "*/*" };

async function get(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), url.includes("stlouisfed") ? 10000 : 20000);
  try {
    const r = await fetch(url, { headers: HEADERS, signal: ctl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();
    if (!text.trim()) throw new Error("leer");
    if (url.endsWith(".txt")) { const rows = text.split(/\r?\n/).filter(l => /^\d{4}-\d{2}-\d{2}\s+[\d.]+\s*$/.test(l)); if (!rows.length) throw new Error("keine Werte"); return rows.slice(-45).join("\n"); }
    if (url.includes("finance.yahoo.com")) { const j = JSON.parse(text); if (!j.spark || !j.spark.result || !j.spark.result.length) throw new Error("keine Kurse"); }
    return text;
  } finally { clearTimeout(t); }
}

async function previous() {
  const base = process.env.PAGES_URL;
  if (!base) return {};
  try { const r = await fetch(base.replace(/\/?$/, "/") + "data.json", { headers: HEADERS }); if (r.ok) return (await r.json()).sources || {}; } catch {}
  return {};
}

const old = await previous();
const out = { fetchedAt: new Date().toISOString(), sources: {} };
for (const [key, urls] of Object.entries(SOURCES)) {
  let done = false;
  for (const url of urls) {
    try { out.sources[key] = { at: new Date().toISOString(), text: await get(url) }; console.log("ok   ", key); done = true; break; }
    catch (e) { console.warn("fehler", key, url.split("?")[0], e.message); }
  }
  if (!done && old[key]) { out.sources[key] = { ...old[key], stale: true }; console.warn("alt  ", key, "letzter Stand", old[key].at); }
}
await mkdir("site", { recursive: true });
await writeFile("site/data.json", JSON.stringify(out));
const okCount = Object.values(out.sources).filter(s => !s.stale).length;
console.log(`${okCount} von ${Object.keys(SOURCES).length} Quellen frisch geladen.`);
