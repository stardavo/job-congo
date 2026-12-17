/** Convertit "23-12-2026" ou "23/12/2026" en "2026-12-23". Retourne undefined si invalide. */
export function frDateToIso(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const m = input.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!m) return undefined;
  const [, d, mo, y] = m;
  const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const t = Date.parse(iso + "T00:00:00Z");
  if (Number.isNaN(t)) return undefined;
  return new Date(t).toISOString().slice(0, 10) === iso ? iso : undefined;
}

const FR_MONTHS: Record<string, number> = {
  janvier: 1, janv: 1, fevrier: 2, fevr: 2, fev: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7,
  aout: 8, septembre: 9, sept: 9, octobre: 10, oct: 10, novembre: 11, nov: 11, decembre: 12, dec: 12,
};

/** Lecture tolérante d'une date : JJ/MM/AAAA, « 10 décembre 2026 », ISO ou format RSS. */
export function parseLooseDate(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const s = input.trim();
  const fr = frDateToIso(s.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{4}/)?.[0]);
  if (fr) return fr;
  const plain = s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const m = plain.match(/(\d{1,2})(?:er)?\s+([a-z]+)\.?\s+(\d{4})/);
  if (m && FR_MONTHS[m[2]]) return frDateToIso(`${m[1]}/${FR_MONTHS[m[2]]}/${m[3]}`);
  const t = Date.parse(s);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString().slice(0, 10);
}
