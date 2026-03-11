import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import ColorSelector, {
  ColorPills,
  colorsArrayToString,
  stringToColorsArray,
} from "../components/ColorSelector";

function getFormatOptions(format) {
  switch (format) {
    case "BO1":
      return ["1-0", "0-1"];
    case "BO2":
      return ["2-0", "1-1", "0-2"];
    case "BO3":
    default:
      return ["2-0", "2-1", "1-2", "0-2", "1-1"];
  }
}

function getGameCountFromFormat(format) {
  switch (format) {
    case "BO1":
      return 1;
    case "BO2":
      return 2;
    case "BO3":
    default:
      return 3;
  }
}

function buildGameScores(format, existingScores = []) {
  const gameCount = getGameCountFromFormat(format);
  return Array.from({ length: gameCount }, (_, index) => ({
    lore_for: existingScores[index]?.lore_for ?? "",
    lore_against: existingScores[index]?.lore_against ?? "",
  }));
}

function sumGameScores(gameScores) {
  return gameScores.reduce(
    (acc, game) => {
      const loreFor =
        game.lore_for === "" || game.lore_for === null ? 0 : Number(game.lore_for);
      const loreAgainst =
        game.lore_against === "" || game.lore_against === null
          ? 0
          : Number(game.lore_against);

      return {
        lore_for: acc.lore_for + (Number.isNaN(loreFor) ? 0 : loreFor),
        lore_against:
          acc.lore_against + (Number.isNaN(loreAgainst) ? 0 : loreAgainst),
      };
    },
    { lore_for: 0, lore_against: 0 }
  );
}

function hasAtLeastOneCompleteGame(gameScores) {
  return gameScores.some(
    (game) => game.lore_for !== "" && game.lore_against !== ""
  );
}

function areGameScoresValid(gameScores) {
  return gameScores.every(
    (game) =>
      (game.lore_for === "" && game.lore_against === "") ||
      (game.lore_for !== "" && game.lore_against !== "")
  );
}

function getDeckDisplayName(deck) {
  if (!deck) return "";
  if (deck.name && deck.version) return `${deck.name} • ${deck.version}`;
  if (deck.name) return deck.name;
  if (deck.archetype && deck.version) return `${deck.archetype} • ${deck.version}`;
  if (deck.archetype) return deck.archetype;
  return `Deck #${deck.id}`;
}

function parseStructuredNotes(notes) {
  if (!notes) {
    return {
      gameScores: [],
      cleanedNotes: "",
      extractedRoundNumber: "",
      extractedPlayerDeck: "",
      isNoShow: false,
      isDrop: false,
    };
  }

  let cleanedNotes = notes;
  let extractedRoundNumber = "";
  let extractedPlayerDeck = "";
  let isNoShow = false;
  let isDrop = false;

  const roundMatch = cleanedNotes.match(/^Ronde\s+(\d+)\s+•\s*/i);
  if (roundMatch) {
    extractedRoundNumber = roundMatch[1];
    cleanedNotes = cleanedNotes.replace(/^Ronde\s+\d+\s+•\s*/i, "");
  }

  const noShowMatch = cleanedNotes.match(/^NoShow(?:\s+•\s*|\n|$)/i);
  if (noShowMatch) {
    isNoShow = true;
    cleanedNotes = cleanedNotes.replace(/^NoShow(?:\s+•\s*|\n|$)/i, "");
  }

  const dropMatch = cleanedNotes.match(/^Drop(?:\s+•\s*|\n|$)/i);
  if (dropMatch) {
    isDrop = true;
    cleanedNotes = cleanedNotes.replace(/^Drop(?:\s+•\s*|\n|$)/i, "");
  }

  const deckMatch = cleanedNotes.match(/^Deck:\s*(.+?)(?:\s+•\s*|\n|$)/i);
  if (deckMatch) {
    extractedPlayerDeck = deckMatch[1].trim();
    cleanedNotes = cleanedNotes.replace(/^Deck:\s*.+?(?:\s+•\s*|\n|$)/i, "");
  }

  let gameScores = [];
  const gamesMatch = cleanedNotes.match(/^Games:\s*(.+?)(?:\s+•\s*|\n|$)/i);

  if (gamesMatch) {
    const gamesBlock = gamesMatch[1];
    const regex = /G(\d+)\s+(\d+)-(\d+)/gi;
    let match;

    while ((match = regex.exec(gamesBlock)) !== null) {
      gameScores.push({
        lore_for: match[2],
        lore_against: match[3],
      });
    }

    cleanedNotes = cleanedNotes.replace(/^Games:\s*.+?(?:\s+•\s*|\n|$)/i, "");
  }

  return {
    gameScores,
    cleanedNotes: cleanedNotes.trim(),
    extractedRoundNumber,
    extractedPlayerDeck,
    isNoShow,
    isDrop,
  };
}

function formatNotesWithMeta({
  roundNumber,
  playerDeckLabel,
  gameScores,
  notes,
  includeGames = true,
  noShow = false,
  drop = false,
}) {
  const parts = [];

  if (roundNumber) {
    parts.push(`Ronde ${roundNumber}`);
  }

  if (noShow) {
    parts.push("NoShow");
  }

  if (drop) {
    parts.push("Drop");
  }

  if (playerDeckLabel) {
    parts.push(`Deck: ${playerDeckLabel}`);
  }

  if (includeGames) {
    const serializedGames = gameScores
      .map((game, index) => {
        if (game.lore_for === "" || game.lore_against === "") return null;
        return `G${index + 1} ${game.lore_for}-${game.lore_against}`;
      })
      .filter(Boolean);

    if (serializedGames.length > 0) {
      parts.push(`Games: ${serializedGames.join(" | ")}`);
    }
  }

  if ((notes || "").trim()) {
    parts.push(notes.trim());
  }

  return parts.join(" • ").trim() || null;
}

function extractRoundNumber(round) {
  const notes = round.notes || "";
  const match = notes.match(/^Ronde\s+(\d+)\s+•\s*/i);
  if (match) return Number(match[1]);
  return null;
}

function getPlayerDeckFromNotes(round) {
  const notes = round.notes || "";
  const match = notes.match(/(?:^|•\s*)Deck:\s*(.+?)(?:\s+•\s*|\n|$)/i);
  return match ? match[1].trim() : "";
}

function isNoShowRound(round) {
  if (round?.noshow) return true;
  const notes = round?.notes || "";
  return /(?:^|•\s*)NoShow(?:\s+•\s*|\n|$)/i.test(notes);
}

function isDropRound(round) {
  const notes = round?.notes || "";
  return /(?:^|•\s*)Drop(?:\s+•\s*|\n|$)/i.test(notes);
}

function isTournamentClosed(tournament) {
  if (!tournament) return false;

  if (tournament.is_finished === true || tournament.finished === true || tournament.closed === true) {
    return true;
  }

  const candidates = [
    tournament.status,
    tournament.state,
    tournament.phase,
    tournament.progress,
  ]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase());

  return candidates.some((value) =>
    [
      "terminé",
      "termine",
      "finished",
      "complete",
      "completed",
      "closed",
      "done",
      "ended",
      "end",
    ].includes(value)
  );
}

function getTournamentOptionLabel(tournament) {
  return isTournamentClosed(tournament)
    ? `${tournament.name} (Terminé)`
    : tournament.name;
}

function getResultBadgeClasses(result) {
  if (["2-0", "2-1", "1-0"].includes(result)) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  if (result === "1-1") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  }
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function getEventBadgeClasses(round) {
  if (!round.tournament_id) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  return "border-sky-500/30 bg-sky-500/10 text-sky-300";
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

function getDeckBadgeClasses() {
  return "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300";
}

function getNoShowBadgeClasses() {
  return "border-red-600 bg-red-600/20 text-red-200 font-bold underline tracking-wide";
}

function getDropBadgeClasses() {
  return "border-rose-600 bg-rose-600/20 text-rose-200 font-bold underline tracking-wide";
}

export default function Rounds() {
  const [rounds, setRounds] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [decks, setDecks] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    tournament_id: "",
    round_number: "",
    opponent: "",
    opponent_colors: [],
    result: "2-0",
    play_draw: "OTP",
    format: "BO3",
    notes: "",
    training: false,
    player_deck_id: "",
    no_show: false,
    self_drop: false,
    game_scores: buildGameScores("BO3"),
  };

  const [form, setForm] = useState(emptyForm);

  const isTrainingMode = !form.tournament_id;
  const isTournamentMode = !!form.tournament_id;
  const isNoShowMode = isTournamentMode && form.no_show;
  const isSelfDropMode = isTournamentMode && form.self_drop;

  const tournamentMap = useMemo(() => {
    const map = {};
    tournaments.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tournaments]);

  const deckMap = useMemo(() => {
    const map = {};
    decks.forEach((deck) => {
      map[deck.id] = deck;
    });
    return map;
  }, [decks]);

  const selectedTournament = useMemo(() => {
    if (!form.tournament_id) return null;
    return tournamentMap[Number(form.tournament_id)] || null;
  }, [form.tournament_id, tournamentMap]);

  const selectedPlayerDeck = useMemo(() => {
    if (!form.player_deck_id) return null;
    return deckMap[Number(form.player_deck_id)] || null;
  }, [form.player_deck_id, deckMap]);

  const isSelectedTournamentClosed = useMemo(() => {
    return isTournamentClosed(selectedTournament);
  }, [selectedTournament]);

  const effectiveFormat = useMemo(() => {
    if (selectedTournament?.format) {
      return selectedTournament.format;
    }
    return form.format;
  }, [selectedTournament, form.format]);

  const currentResultOptions = useMemo(() => {
    if (isNoShowMode) return ["2-0"];
    if (isSelfDropMode) return ["0-2"];
    return getFormatOptions(effectiveFormat);
  }, [effectiveFormat, isNoShowMode, isSelfDropMode]);

  const getNextRoundNumberForTournament = (tournamentId, currentEditingId = null) => {
    if (!tournamentId) return "";

    const relatedRounds = rounds.filter((round) => {
      if (!round.tournament_id) return false;
      if (Number(round.tournament_id) !== Number(tournamentId)) return false;
      if (currentEditingId && round.id === currentEditingId) return false;
      return true;
    });

    if (relatedRounds.length === 0) {
      return "1";
    }

    let maxRoundNumber = 0;

    relatedRounds.forEach((round) => {
      const extracted = extractRoundNumber(round);
      if (extracted && extracted > maxRoundNumber) {
        maxRoundNumber = extracted;
      }
    });

    return String(maxRoundNumber + 1);
  };

  const findDeckIdByLabel = (label) => {
    if (!label) return "";
    const found = decks.find((deck) => getDeckDisplayName(deck) === label);
    return found ? String(found.id) : "";
  };

  const loadRounds = async () => {
    try {
      const res = await api.get("/rounds");
      setRounds(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadTournaments = async () => {
    try {
      const res = await api.get("/tournaments");
      setTournaments(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDecks = async () => {
    try {
      const res = await api.get("/decks");
      setDecks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadRounds();
    loadTournaments();
    loadDecks();
  }, []);

  useEffect(() => {
    if (isTrainingMode || isNoShowMode || isSelfDropMode) return;

    setForm((prev) => {
      const expectedCount = getGameCountFromFormat(effectiveFormat);

      if (prev.game_scores.length === expectedCount) {
        return prev;
      }

      return {
        ...prev,
        game_scores: buildGameScores(effectiveFormat, prev.game_scores),
        result: normalizeResultForFormat(effectiveFormat, prev.result),
      };
    });
  }, [effectiveFormat, isTrainingMode, isNoShowMode, isSelfDropMode]);

  useEffect(() => {
    if (!isNoShowMode) return;

    setForm((prev) => ({
      ...prev,
      result: "2-0",
      play_draw: "OTP",
      opponent_colors: [],
      game_scores: buildGameScores(effectiveFormat),
    }));
  }, [isNoShowMode, effectiveFormat]);

  useEffect(() => {
    if (!isSelfDropMode) return;

    setForm((prev) => ({
      ...prev,
      result: "0-2",
      play_draw: "OTP",
      opponent_colors: [],
      game_scores: buildGameScores(effectiveFormat),
    }));
  }, [isSelfDropMode, effectiveFormat]);

  useEffect(() => {
    if (!selectedTournament || !isTournamentClosed(selectedTournament)) return;

    setForm((prev) => ({
      ...prev,
      tournament_id: "",
      round_number: "",
      opponent: "",
      opponent_colors: [],
      result: normalizeResultForFormat(prev.format, getFormatOptions(prev.format)[0]),
      play_draw: "OTP",
      no_show: false,
      self_drop: false,
      game_scores: buildGameScores(prev.format),
    }));
  }, [selectedTournament]);

  const resetForm = () => {
    setForm({
      ...emptyForm,
      game_scores: buildGameScores("BO3"),
    });
    setEditingId(null);
  };

  const normalizeResultForFormat = (format, currentResult) => {
    const allowed = getFormatOptions(format);
    return allowed.includes(currentResult) ? currentResult : allowed[0];
  };

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;

    if (name === "no_show") {
      setForm((prev) => ({
        ...prev,
        no_show: checked,
        self_drop: checked ? false : prev.self_drop,
        result: checked
          ? "2-0"
          : prev.self_drop
          ? "0-2"
          : normalizeResultForFormat(effectiveFormat, prev.result),
        play_draw: checked ? "OTP" : prev.play_draw || "OTP",
        opponent_colors: checked ? [] : prev.opponent_colors,
        game_scores: checked ? buildGameScores(effectiveFormat) : prev.game_scores,
      }));
      return;
    }

    if (name === "self_drop") {
      setForm((prev) => ({
        ...prev,
        self_drop: checked,
        no_show: checked ? false : prev.no_show,
        result: checked
          ? "0-2"
          : prev.no_show
          ? "2-0"
          : normalizeResultForFormat(effectiveFormat, prev.result),
        play_draw: checked ? "OTP" : prev.play_draw || "OTP",
        opponent_colors: checked ? [] : prev.opponent_colors,
        game_scores: checked ? buildGameScores(effectiveFormat) : prev.game_scores,
      }));
      return;
    }

    if (name === "format") {
      setForm((prev) => ({
        ...prev,
        format: value,
        result: normalizeResultForFormat(value, prev.result),
        game_scores: buildGameScores(value, prev.game_scores),
      }));
      return;
    }

    if (name === "tournament_id") {
      if (!value) {
        setForm((prev) => ({
          ...prev,
          tournament_id: "",
          training: true,
          round_number: "",
          opponent: "",
          no_show: false,
          self_drop: false,
        }));
        return;
      }

      const selected = tournaments.find((t) => String(t.id) === value);

      if (selected && isTournamentClosed(selected)) {
        alert("Ce tournoi est terminé. Il n'est plus possible d'y ajouter des rondes.");
        return;
      }

      const nextFormat = selected?.format || form.format;
      const nextRoundNumber = getNextRoundNumberForTournament(value, editingId);

      setForm((prev) => ({
        ...prev,
        tournament_id: value,
        training: false,
        round_number: nextRoundNumber,
        opponent: prev.opponent,
        result: normalizeResultForFormat(
          selected?.format || prev.format,
          prev.result
        ),
        format: nextFormat,
        player_deck_id: "",
        no_show: prev.no_show,
        self_drop: prev.self_drop,
        game_scores: buildGameScores(
          selected?.format || prev.format,
          prev.game_scores
        ),
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleGameScoreChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      game_scores: prev.game_scores.map((game, gameIndex) =>
        gameIndex === index
          ? {
              ...game,
              [field]: value,
            }
          : game
      ),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalFormat = selectedTournament?.format || form.format;

    if (selectedTournament && isTournamentClosed(selectedTournament)) {
      alert("Ce tournoi est terminé. Impossible d'ajouter une nouvelle ronde.");
      return;
    }

    if (!isNoShowMode && !isSelfDropMode && !colorsArrayToString(form.opponent_colors).trim()) {
      alert("Merci de sélectionner au moins une couleur pour le deck adverse.");
      return;
    }

    if (isTrainingMode && !form.player_deck_id) {
      alert("Merci de sélectionner le deck que tu jouais.");
      return;
    }

    if (!isTrainingMode && !isNoShowMode && !isSelfDropMode && !form.opponent.trim()) {
      alert("Merci de renseigner le nom de l'adversaire.");
      return;
    }

    if (form.tournament_id && !form.round_number) {
      alert("Merci de renseigner le numéro de ronde.");
      return;
    }

    if (!isTrainingMode && !isNoShowMode && !isSelfDropMode) {
      if (!hasAtLeastOneCompleteGame(form.game_scores)) {
        alert("Merci de renseigner au moins une manche complète avec le lore pour et contre.");
        return;
      }

      if (!areGameScoresValid(form.game_scores)) {
        alert("Chaque manche doit avoir un lore pour et un lore contre, ou être laissée vide.");
        return;
      }
    }

    const totals =
      isTrainingMode || isNoShowMode || isSelfDropMode
        ? { lore_for: 0, lore_against: 0 }
        : sumGameScores(form.game_scores);

    const playerDeckLabel = isTrainingMode ? getDeckDisplayName(selectedPlayerDeck) : "";

    const payload = {
      tournament_id: form.tournament_id ? Number(form.tournament_id) : null,
      opponent: isTrainingMode
        ? "Training"
        : isNoShowMode
        ? form.opponent || "NoShow"
        : isSelfDropMode
        ? form.opponent || "Drop"
        : form.opponent,
      opponent_archetype:
        isNoShowMode || isSelfDropMode ? "" : colorsArrayToString(form.opponent_colors),
      result: isNoShowMode
        ? "2-0"
        : isSelfDropMode
        ? "0-2"
        : normalizeResultForFormat(finalFormat, form.result),
      play_draw: isNoShowMode || isSelfDropMode ? null : form.play_draw,
      lore_for: totals.lore_for,
      lore_against: totals.lore_against,
      turns: null,
      format: finalFormat,
      notes: formatNotesWithMeta({
        roundNumber: form.tournament_id ? form.round_number : "",
        playerDeckLabel,
        gameScores: form.game_scores,
        notes: form.notes,
        includeGames: !isTrainingMode && !isNoShowMode && !isSelfDropMode,
        noShow: isNoShowMode,
        drop: isSelfDropMode,
      }),
      training: form.tournament_id ? false : true,
      noshow: isNoShowMode,
    };

    try {
      if (editingId) {
        await api.put(`/rounds/${editingId}`, payload);
      } else {
        await api.post("/rounds", payload);
      }

      const currentTournamentId = form.tournament_id;
      const currentFormat = selectedTournament?.format || form.format;

      await loadRounds();

      if (currentTournamentId) {
        const nextRoundNumber = getNextRoundNumberForTournament(
          currentTournamentId,
          null
        );

        setForm((prev) => ({
          ...prev,
          opponent: "",
          opponent_colors: [],
          result: normalizeResultForFormat(
            currentFormat,
            getFormatOptions(currentFormat)[0]
          ),
          play_draw: "OTP",
          notes: "",
          game_scores: buildGameScores(currentFormat),
          round_number: nextRoundNumber,
          no_show: false,
          self_drop: false,
        }));
        setEditingId(null);
      } else {
        setForm((prev) => ({
          ...prev,
          opponent: "",
          opponent_colors: [],
          result: normalizeResultForFormat(prev.format, getFormatOptions(prev.format)[0]),
          play_draw: "OTP",
          notes: "",
          game_scores: buildGameScores(prev.format),
          player_deck_id: "",
          no_show: false,
          self_drop: false,
        }));
        setEditingId(null);
      }
    } catch (err) {
      console.error(err);
      alert("Impossible d'enregistrer le round.");
    }
  };

  const handleEdit = (r) => {
    const linkedTournament = r.tournament_id ? tournamentMap[r.tournament_id] : null;
    const resolvedFormat = linkedTournament?.format || r.format || "BO3";

    const parsed = parseStructuredNotes(r.notes || "");
    const parsedScores =
      parsed.gameScores.length > 0
        ? buildGameScores(resolvedFormat, parsed.gameScores)
        : buildGameScores(resolvedFormat, [
            {
              lore_for: r.lore_for ?? "",
              lore_against: r.lore_against ?? "",
            },
          ]);

    setEditingId(r.id);
    setForm({
      tournament_id: r.tournament_id ? String(r.tournament_id) : "",
      round_number: parsed.extractedRoundNumber,
      opponent: r.training ? "" : r.opponent || "",
      opponent_colors: stringToColorsArray(r.opponent_archetype || ""),
      result: normalizeResultForFormat(resolvedFormat, r.result),
      play_draw: r.play_draw || "OTP",
      format: resolvedFormat,
      notes: parsed.cleanedNotes,
      training: !!r.training,
      player_deck_id: r.training ? findDeckIdByLabel(parsed.extractedPlayerDeck) : "",
      no_show: parsed.isNoShow || !!r.noshow,
      self_drop: parsed.isDrop,
      game_scores: parsedScores,
    });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Voulez-vous vraiment supprimer cette ronde ?");
    if (!ok) return;

    try {
      await api.delete(`/rounds/${id}`);
      if (editingId === id) resetForm();
      await loadRounds();
    } catch (err) {
      console.error(err);
      alert("Impossible de supprimer la ronde.");
    }
  };

  const exportCsv = () => {
    window.open(
      `http://${window.location.hostname}:8010/export/rounds.csv`,
      "_blank"
    );
  };

  const getEventLabel = (round) => {
    if (!round.tournament_id) return "Session training";
    const tournament = tournamentMap[round.tournament_id];
    return tournament ? tournament.name : "Tournoi";
  };

  const getRoundLabel = (round) => {
    const notes = round.notes || "";
    const match = notes.match(/^Ronde\s+(\d+)/i);
    return match ? `Ronde ${match[1]}` : null;
  };

  const getVisibleNotes = (round) => {
    const notes = round.notes || "";
    return notes
      .replace(/^Ronde\s+\d+\s+•\s*/i, "")
      .replace(/^NoShow(?:\s+•\s*|\n|$)/i, "")
      .replace(/^Drop(?:\s+•\s*|\n|$)/i, "")
      .replace(/^Deck:\s*.+?(?:\s+•\s*|\n|$)/i, "")
      .replace(/^Games:\s*.+?(?:\s+•\s*|\n|$)/i, "")
      .trim();
  };

  const getGamesSummary = (round) => {
    const notes = round.notes || "";
    const match = notes.match(/Games:\s*(.+?)(?:\s+•\s*|\n|$)/i);
    return match ? match[1] : null;
  };

  const getPlayerDeckLabel = (round) => {
    return getPlayerDeckFromNotes(round);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[520px_minmax(780px,1fr)] 2xl:grid-cols-[560px_minmax(980px,1fr)]">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="mb-6 text-4xl font-bold text-white">
          {editingId ? "Modifier une ronde" : "Ajout rapide de round"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <select
            name="tournament_id"
            value={form.tournament_id}
            onChange={handleChange}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            <option value="">Sans tournoi</option>
            {tournaments.map((tournament) => (
              <option
                key={tournament.id}
                value={tournament.id}
                disabled={isTournamentClosed(tournament)}
              >
                {getTournamentOptionLabel(tournament)}
              </option>
            ))}
          </select>

          {form.tournament_id && (
            <input
              type="number"
              min="1"
              name="round_number"
              value={form.round_number}
              onChange={handleChange}
              placeholder="Numéro de ronde"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            />
          )}

          {isTournamentMode && !isSelectedTournamentClosed && (
            <div className="grid grid-cols-1 gap-3">
              <label className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-white">
                <input
                  type="checkbox"
                  name="no_show"
                  checked={form.no_show}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900"
                />
                <span className="font-medium">Victoire par NoShow / Drop</span>
              </label>

              <label className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-white">
                <input
                  type="checkbox"
                  name="self_drop"
                  checked={form.self_drop}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900"
                />
                <span className="font-medium">Je drop le tournoi</span>
              </label>
            </div>
          )}

          {!isTrainingMode && (
            <input
              name="opponent"
              value={form.opponent}
              onChange={handleChange}
              placeholder={
                isNoShowMode
                  ? "Adversaire (optionnel)"
                  : isSelfDropMode
                  ? "Adversaire (optionnel)"
                  : "Opponent"
              }
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
              required={!isNoShowMode && !isSelfDropMode}
              disabled={isSelectedTournamentClosed}
            />
          )}

          {isTrainingMode && (
            <select
              name="player_deck_id"
              value={form.player_deck_id}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            >
              <option value="">Choisir mon deck joué</option>
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  {getDeckDisplayName(deck)}
                </option>
              ))}
            </select>
          )}

          {!isNoShowMode && !isSelfDropMode && !isSelectedTournamentClosed && (
            <ColorSelector
              value={form.opponent_colors}
              onChange={(colors) =>
                setForm((prev) => ({
                  ...prev,
                  opponent_colors: colors,
                }))
              }
              max={2}
              label="Couleurs du deck adverse"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <select
              name="result"
              value={isNoShowMode ? "2-0" : isSelfDropMode ? "0-2" : form.result}
              onChange={handleChange}
              disabled={isNoShowMode || isSelfDropMode || isSelectedTournamentClosed}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {currentResultOptions.map((resultValue) => (
                <option key={resultValue} value={resultValue}>
                  {resultValue}
                </option>
              ))}
            </select>

            {!isNoShowMode && !isSelfDropMode ? (
              <select
                name="play_draw"
                value={form.play_draw}
                onChange={handleChange}
                disabled={isSelectedTournamentClosed}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="OTP">OTP</option>
                <option value="OTD">OTD</option>
              </select>
            ) : (
              <div className="flex items-center rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                {isNoShowMode
                  ? "NoShow : pas de OTP / OTD"
                  : "Drop : pas de OTP / OTD"}
              </div>
            )}
          </div>

          {!isTrainingMode && !isNoShowMode && !isSelfDropMode && !isSelectedTournamentClosed && (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">Scores de manches</div>
                  <div className="text-sm text-slate-400">
                    Saisie du lore par partie de la ronde, sans addition affichée.
                  </div>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-sm font-semibold ${getFormatBadgeClasses(
                    effectiveFormat
                  )}`}
                >
                  {effectiveFormat}
                </span>
              </div>

              <div className="space-y-3">
                {form.game_scores.map((game, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3"
                  >
                    <div className="mb-2 text-sm font-medium text-slate-300">
                      Manche {index + 1}
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] gap-3">
                      <input
                        type="number"
                        min="0"
                        value={game.lore_for}
                        onChange={(e) =>
                          handleGameScoreChange(index, "lore_for", e.target.value)
                        }
                        placeholder="Mon lore"
                        className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
                      />

                      <div className="flex items-center justify-center text-slate-500">
                        -
                      </div>

                      <input
                        type="number"
                        min="0"
                        value={game.lore_against}
                        onChange={(e) =>
                          handleGameScoreChange(index, "lore_against", e.target.value)
                        }
                        placeholder="Lore adverse"
                        className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {form.tournament_id ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
              <div className="mb-1 text-xs uppercase tracking-wide text-slate-400">
                Format du tournoi
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full border px-3 py-1 text-sm font-semibold ${getFormatBadgeClasses(
                    effectiveFormat
                  )}`}
                >
                  {effectiveFormat}
                </span>
                <span className="text-sm text-slate-300">
                  {isSelectedTournamentClosed
                    ? "Tournoi terminé : ajout de ronde verrouillé."
                    : "Format repris automatiquement depuis le tournoi sélectionné."}
                </span>
              </div>
            </div>
          ) : (
            <select
              name="format"
              value={form.format}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            >
              <option value="BO1">BO1</option>
              <option value="BO2">BO2</option>
              <option value="BO3">BO3</option>
            </select>
          )}

          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Notes"
            rows={5}
            disabled={isSelectedTournamentClosed}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
            {isSelectedTournamentClosed
              ? "Ce tournoi est terminé. Il n'est plus possible d'ajouter ou préparer une nouvelle ronde dessus."
              : isNoShowMode
              ? "Mode NoShow actif : victoire 2-0 automatique, sans deck adverse, sans lore et sans OTP/OTD."
              : isSelfDropMode
              ? "Mode Drop actif : défaite 0-2 automatique, sans deck adverse, sans lore et sans OTP/OTD."
              : form.tournament_id
              ? `Mode tournoi actif : le numéro de ronde est requis, prérempli automatiquement, et le format est défini sur ${effectiveFormat}.`
              : "Mode entraînement : aucun numéro de ronde nécessaire. Tu sélectionnes ton deck joué pour les statistiques futures."}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isSelectedTournamentClosed}
              className="rounded-2xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {editingId ? "Mettre à jour" : "Ajouter le round"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-2xl border border-slate-600 px-6 py-3 font-semibold text-white transition hover:bg-slate-800"
              >
                Annuler
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="flex min-h-0 min-w-0 flex-col rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-4xl font-bold leading-tight text-white">
            Historique des rounds
          </h2>
          <button
            onClick={exportCsv}
            className="shrink-0 rounded-2xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-500"
          >
            Export CSV
          </button>
        </div>

        <div className="max-h-[calc(100vh-220px)] min-h-0 flex-1 space-y-4 overflow-y-auto pr-2">
          {rounds.length === 0 ? (
            <p className="text-slate-400">Aucune ronde enregistrée.</p>
          ) : (
            rounds.map((r) => {
              const visibleNotes = getVisibleNotes(r);
              const roundLabel = getRoundLabel(r);
              const gamesSummary = getGamesSummary(r);
              const playerDeckLabel = getPlayerDeckLabel(r);
              const roundIsNoShow = isNoShowRound(r);
              const roundIsDrop = isDropRound(r);

              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!roundIsNoShow && !roundIsDrop && (
                          <ColorPills
                            colors={stringToColorsArray(r.opponent_archetype || "")}
                            size="sm"
                          />
                        )}
                        <span className="text-slate-500">vs</span>
                        <span className="truncate text-3xl font-semibold text-white">
                          {r.training ? "Training" : r.opponent}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getEventBadgeClasses(
                            r
                          )}`}
                        >
                          {getEventLabel(r)}
                        </span>

                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getFormatBadgeClasses(
                            r.format
                          )}`}
                        >
                          {r.format}
                        </span>

                        {roundLabel && (
                          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300">
                            {roundLabel}
                          </span>
                        )}

                        {!roundIsNoShow && !roundIsDrop && r.play_draw && (
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getPlayDrawBadgeClasses(
                              r.play_draw
                            )}`}
                          >
                            {r.play_draw}
                          </span>
                        )}

                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getResultBadgeClasses(
                            r.result
                          )}`}
                        >
                          {r.result}
                        </span>

                        {roundIsNoShow && (
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getNoShowBadgeClasses()}`}
                          >
                            NoShow
                          </span>
                        )}

                        {roundIsDrop && (
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getDropBadgeClasses()}`}
                          >
                            Drop
                          </span>
                        )}

                        {playerDeckLabel && (
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getDeckBadgeClasses()}`}
                          >
                            {playerDeckLabel}
                          </span>
                        )}
                      </div>

                      {gamesSummary && !r.training && !roundIsNoShow && !roundIsDrop && (
                        <div className="mt-4 break-words text-sm leading-6 text-slate-400">
                          Détail manches : {gamesSummary}
                        </div>
                      )}

                      {visibleNotes && (
                        <div className="mt-3 break-words text-sm leading-6 text-slate-500">
                          Note : {visibleNotes}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => handleEdit(r)}
                        className="rounded-xl border border-amber-500/30 px-3 py-2 text-amber-400 hover:bg-amber-500/10"
                        title="Modifier la ronde"
                      >
                        ✏️
                      </button>

                      <button
                        onClick={() => handleDelete(r.id)}
                        className="rounded-xl border border-red-500/30 px-3 py-2 text-red-400 hover:bg-red-500/10"
                        title="Supprimer la ronde"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}