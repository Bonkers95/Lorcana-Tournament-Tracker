import { ColorPills, stringToColorsArray } from "./ColorSelector";

function isNoShowRound(round) {
  if (round?.noshow) return true;
  const notes = round?.notes || "";
  return /(?:^|•\s*)NoShow(?:\s+•\s*|\n|$)/i.test(notes);
}

function getRoundLabel(round) {
  const notes = round.notes || "";
  const match = notes.match(/^Ronde\s+(\d+)/i);
  return match ? `Ronde ${match[1]}` : null;
}

function getGamesSummary(round) {
  const notes = round.notes || "";
  const match = notes.match(/Games:\s*(.+?)(?:\s+•\s*|\n|$)/i);
  return match ? match[1] : null;
}

function getVisibleNotes(round) {
  const notes = round.notes || "";
  return notes
    .replace(/^Ronde\s+\d+\s+•\s*/i, "")
    .replace(/^NoShow(?:\s+•\s*|\n|$)/i, "")
    .replace(/^Deck:\s*.+?(?:\s+•\s*|\n|$)/i, "")
    .replace(/^Games:\s*.+?(?:\s+•\s*|\n|$)/i, "")
    .trim();
}

function getResultBadgeClasses(result) {
  if (["2-0", "2-1", "1-0"].includes(result)) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  if (result === "1-1") {
    return "border-blue-500/30 bg-blue-500/10 text-blue-300";
  }
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function getFormatBadgeClasses(format) {
  switch (format) {
    case "BO1":
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
    case "BO2":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "BO3":
    default:
      return "border-violet-500/30 bg-violet-500/10 text-violet-300";
  }
}

function getPlayDrawBadgeClasses(playDraw) {
  if (playDraw === "OTP") {
    return "border-orange-500/30 bg-orange-500/10 text-orange-300";
  }
  return "border-pink-500/30 bg-pink-500/10 text-pink-300";
}

function getNoShowBadgeClasses() {
  return "border-red-600 bg-red-600/20 text-red-200 font-bold underline tracking-wide";
}

export default function RoundCard({
  round,
  showEventBadge = false,
  eventLabel = "",
  onEdit,
  onDelete,
  exportMode = false,
}) {
  const roundIsNoShow = isNoShowRound(round);
  const roundLabel = getRoundLabel(round);
  const gamesSummary = getGamesSummary(round);
  const visibleNotes = getVisibleNotes(round);

  return (
    <div
      className={
        exportMode
          ? "rounded-2xl border border-slate-700 bg-slate-900/70 p-5"
          : "rounded-2xl border border-slate-800 bg-slate-950/60 p-6"
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {!roundIsNoShow && (
              <ColorPills
                colors={stringToColorsArray(round.opponent_archetype || "")}
                size="sm"
              />
            )}
            <span className="text-slate-500">vs</span>
            <span className="truncate text-3xl font-semibold text-white">
              {round.training ? "Training" : round.opponent || "NoShow"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {showEventBadge && eventLabel && (
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                {eventLabel}
              </span>
            )}

            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${getFormatBadgeClasses(
                round.format
              )}`}
            >
              {round.format}
            </span>

            {roundLabel && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300">
                {roundLabel}
              </span>
            )}

            {!roundIsNoShow && round.play_draw && (
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${getPlayDrawBadgeClasses(
                  round.play_draw
                )}`}
              >
                {round.play_draw}
              </span>
            )}

            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${getResultBadgeClasses(
                round.result
              )}`}
            >
              {round.result}
            </span>

            {roundIsNoShow && (
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${getNoShowBadgeClasses()}`}
              >
                NoShow
              </span>
            )}
          </div>

          <div className="mt-4 text-base text-white">
            Deck adverse : {round.opponent_archetype || "—"}
          </div>

          {gamesSummary && !round.training && !roundIsNoShow && (
            <div className="mt-3 break-words text-sm leading-6 text-slate-400">
              Détail manches : {gamesSummary}
            </div>
          )}

          {visibleNotes && (
            <div className="mt-3 break-words text-sm leading-6 text-slate-500">
              Note : {visibleNotes}
            </div>
          )}
        </div>

        {!exportMode && (onEdit || onDelete) && (
          <div className="flex shrink-0 gap-2">
            {onEdit && (
              <button
                onClick={onEdit}
                className="rounded-xl border border-amber-500/30 px-3 py-2 text-amber-400 hover:bg-amber-500/10"
                title="Modifier la ronde"
              >
                ✏️
              </button>
            )}

            {onDelete && (
              <button
                onClick={onDelete}
                className="rounded-xl border border-red-500/30 px-3 py-2 text-red-400 hover:bg-red-500/10"
                title="Supprimer la ronde"
              >
                🗑️
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}