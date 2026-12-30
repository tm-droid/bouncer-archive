// Every player on a saved scorecard, with the Cricbuzz id their profile opens by.
//
// The national squad pages `bouncer-api` walks hold about 600 men and none of the domestic players: Glenn
// Maxwell, on no current squad page, could not be found. `idx/players.json` is read there and merged in.

const PROFILE_ID = /\/profiles\/(\d{1,9})(?:\/|$)/;
const ROLE_TAGS = /\s*\((?:c|wk|c\s*&\s*wk|wk\s*&\s*c|sub)\)/gi;

/** A scorecard's name without "(c & wk)". Blank when it is not a full one: older cards say only "Maxwell". */
export function playerName(raw) {
  const name = String(raw ?? "").replace(ROLE_TAGS, "").replace(/\s+/g, " ").trim();
  return name.length <= 60 && /^\p{L}[\p{L}\p{M}.'’-]+(?: [\p{L}\p{M}.'’-]+)+$/u.test(name) ? name : "";
}

/** Whether `code` ("IDNW") can stand for `name` ("Indonesia Women"): its letters in order, from the same first one. */
function abbreviates(code, name) {
  const letters = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  let at = -1;
  for (const [i, c] of [...code.toLowerCase()].entries()) {
    at = letters.indexOf(c, at + 1);
    if (at < 0 || (i === 0 && at !== 0)) return false;
  }
  return code.length > 0;
}

/** Which of the two sides an innings is, or -1 when its label fits neither or both. */
export function sideOf(label, teams) {
  const text = String(label ?? "").trim();
  const exact = teams.findIndex((t) => t && t.toLowerCase() === text.toLowerCase());
  if (exact >= 0) return exact;
  const fits = teams.map((t) => !!t && abbreviates(text, t));
  return fits[0] === fits[1] ? -1 : fits.indexOf(true);
}

/** `[id, name, team]` for everyone who batted or bowled in a match; `team` is blank when it cannot be told. */
export function playersOf(scorecard, teams) {
  const out = new Map();
  for (const innings of Array.isArray(scorecard?.innings) ? scorecard.innings : []) {
    const batting = sideOf(innings?.teamName, teams);
    const add = (list, side) => {
      for (const p of Array.isArray(list) ? list : []) {
        const id = PROFILE_ID.exec(String(p?.profileUrl ?? ""))?.[1];
        const name = playerName(p?.name);
        if (id && name && !out.has(id)) out.set(id, [id, name, teams[side] ?? ""]);
      }
    };
    add(innings?.batsmen, batting);
    add(innings?.bowlers, batting < 0 ? -1 : 1 - batting);
  }
  return [...out.values()];
}

/** `incoming` over `existing` by id, never removing anybody; a blank team does not replace a known one. */
export function mergePlayerRows(existing, incoming) {
  const byId = new Map(existing.map((r) => [r[0], r]));
  for (const [id, name, team] of incoming) byId.set(id, [id, name, team || byId.get(id)?.[2] || ""]);
  return [...byId.values()].sort((a, b) => Number(a[0]) - Number(b[0]));
}
