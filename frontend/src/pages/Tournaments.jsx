import { useEffect, useMemo, useRef, useState } from "react";
import * as htmlToImage from "html-to-image";
import { api } from "../api";
import { ColorPills, stringToColorsArray } from "../components/ColorSelector";
import RoundCard from "../components/RoundCard";

function getCountryNameFr(code) {
  const map = {
    FR: "France",
    DE: "Allemagne",
    BE: "Belgique",
    ES: "Espagne",
    IT: "Italie",
    PT: "Portugal",
    NL: "Pays-Bas",
    LU: "Luxembourg",
    CH: "Suisse",
    AT: "Autriche",
    PL: "Pologne",
    CZ: "Tchéquie",
    IE: "Irlande",
    GB: "Royaume-Uni",
    US: "États-Unis",
    CA: "Canada",
    JP: "Japon",
  };

  return map[code?.toUpperCase()] || "";
}

function FlagIcon({ countryCode, countryName }) {
  if (!countryCode || countryCode.length !== 2) {
    return <span className="text-sky-200">📍</span>;
  }

  const code = countryCode.toLowerCase();

  return (
    <img
      src={`https://flagcdn.com/20x15/${code}.png`}
      alt={countryName || countryCode}
      title={countryName || countryCode}
      className="inline-block h-[15px] w-5 rounded-[2px] object-cover"
      loading="lazy"
    />
  );
}

function guessCountryCode(text = "") {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const countries = [
    { match: ["france"], code: "FR" },
    { match: ["germany", "deutschland", "allemagne"], code: "DE" },
    { match: ["belgium", "belgique"], code: "BE" },
    { match: ["spain", "espagne"], code: "ES" },
    { match: ["italy", "italie"], code: "IT" },
    { match: ["portugal"], code: "PT" },
    { match: ["netherlands", "pays bas", "pays-bas"], code: "NL" },
    { match: ["luxembourg"], code: "LU" },
    { match: ["switzerland", "suisse"], code: "CH" },
    { match: ["austria", "autriche"], code: "AT" },
    { match: ["poland", "pologne"], code: "PL" },
    { match: ["czechia", "czech republic", "republique tcheque", "tchequie"], code: "CZ" },
    { match: ["ireland", "irlande"], code: "IE" },
    {
      match: ["united kingdom", "uk", "royaume uni", "royaume-uni", "england", "scotland", "wales"],
      code: "GB",
    },
    {
      match: ["united states", "united states of america", "usa", "etats unis", "etats-unis"],
      code: "US",
    },
    { match: ["canada"], code: "CA" },
    { match: ["japan", "japon"], code: "JP" },
  ];

  for (const country of countries) {
    if (country.match.some((m) => normalized.includes(m))) {
      return country.code;
    }
  }

  return "";
}

function buildGoogleMapsUrl(location) {
  if (!location) return "#";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

function extractPlaceData(item, fallbackLocation) {
  const address = item?.address || {};
  const displayName = item?.display_name || fallbackLocation || "";

  const displayParts = displayName
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const city =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county ||
    (displayParts.length >= 2 ? displayParts[displayParts.length - 2] : "");

  const detectedCountry =
    address.country ||
    (displayParts.length >= 1 ? displayParts[displayParts.length - 1] : "");

  const countryCode =
    (address.country_code || "").toUpperCase() ||
    guessCountryCode(detectedCountry) ||
    guessCountryCode(displayName) ||
    guessCountryCode(fallbackLocation);

  const country = getCountryNameFr(countryCode) || detectedCountry;

  const placeName =
    item?.name ||
    address.attraction ||
    address.building ||
    address.amenity ||
    address.shop ||
    address.office ||
    address.house ||
    address.road ||
    displayParts[0] ||
    fallbackLocation ||
    "";

  return {
    placeName,
    city,
    country,
    countryCode,
    displayName,
  };
}

function getEventTypeBadgeClasses(eventType) {
  switch (eventType) {
    case "Core":
      return "border-violet-500/30 bg-violet-500/10 text-violet-300";
    case "Infinity":
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
    case "Draft":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "Scellé":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "Mousquetaire":
      return "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300";
    default:
      return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  }
}

function getEventTypeButtonClasses(eventType, active) {
  const base = "rounded-2xl border px-4 py-2 text-sm font-semibold transition";

  if (!active) {
    return `${base} border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-900`;
  }

  switch (eventType) {
    case "Core":
      return `${base} border-violet-500 bg-violet-600 text-white`;
    case "Infinity":
      return `${base} border-cyan-500 bg-cyan-600 text-white`;
    case "Draft":
      return `${base} border-amber-500 bg-amber-600 text-white`;
    case "Scellé":
      return `${base} border-emerald-500 bg-emerald-600 text-white`;
    case "Mousquetaire":
      return `${base} border-fuchsia-500 bg-fuchsia-600 text-white`;
    default:
      return `${base} border-violet-500 bg-violet-600 text-white`;
  }
}

function getStatusBadgeClasses(status) {
  if (status === "finished") {
    return "border-slate-500/30 bg-slate-500/10 text-slate-300";
  }
  return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
}

function getStatusLabel(status) {
  return status === "finished" ? "Terminé" : "Actif";
}

const EVENT_TYPES = ["Core", "Infinity", "Draft", "Scellé", "Mousquetaire"];
const MATCH_FORMATS = ["BO1", "BO2", "BO3"];
const TOURNAMENT_STATUS_OPTIONS = [
  { value: "ongoing", label: "Actif" },
  { value: "finished", label: "Terminé" },
];

export default function Tournaments() {
  const [tournaments, setTournaments] = useState([]);
  const [decks, setDecks] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState(null);
  const [locationMeta, setLocationMeta] = useState({});
  const [loadingLocations, setLoadingLocations] = useState({});
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");
  const [isExporting, setIsExporting] = useState(false);

  const exportRef = useRef(null);

  const emptyForm = {
    name: "",
    date: "",
    location: "",
    format: "BO3",
    event_type: "Core",
    status: "ongoing",
    final_standing: "",
    notes: "",
    deck_id: "",
  };

  const [form, setForm] = useState(emptyForm);

  const deckMap = useMemo(() => {
    const map = {};
    decks.forEach((deck) => {
      map[deck.id] = deck;
    });
    return map;
  }, [decks]);

  const availableYears = useMemo(() => {
    const years = tournaments
      .map((t) => (t.date ? String(t.date).slice(0, 4) : null))
      .filter(Boolean);

    return [...new Set(years)].sort((a, b) => Number(b) - Number(a));
  }, [tournaments]);

  const filteredTournaments = useMemo(() => {
    let items = tournaments;

    if (selectedYear !== "all") {
      items = items.filter((t) => t.date && String(t.date).slice(0, 4) === selectedYear);
    }

    if (selectedStatusFilter !== "all") {
      items = items.filter((t) => (t.status || "ongoing") === selectedStatusFilter);
    }

    return items;
  }, [tournaments, selectedYear, selectedStatusFilter]);

  const selectedTournament = useMemo(
    () => tournaments.find((t) => t.id === selectedTournamentId) || null,
    [tournaments, selectedTournamentId]
  );

  const roundsByTournamentId = useMemo(() => {
    const map = {};

    rounds.forEach((round) => {
      if (!map[round.tournament_id]) {
        map[round.tournament_id] = [];
      }
      map[round.tournament_id].push(round);
    });

    return map;
  }, [rounds]);

  const tournamentStatsMap = useMemo(() => {
    const stats = {};

    tournaments.forEach((tournament) => {
      const tournamentRounds = roundsByTournamentId[tournament.id] || [];
      const total = tournamentRounds.length;
      const wins = tournamentRounds.filter((r) =>
        ["2-0", "2-1", "1-0"].includes(r.result)
      ).length;
      const draws = tournamentRounds.filter((r) => r.result === "1-1").length;
      const losses = total - wins - draws;

      stats[tournament.id] = {
        total,
        wins,
        draws,
        losses,
      };
    });

    return stats;
  }, [tournaments, roundsByTournamentId]);

  const selectedTournamentRounds = useMemo(() => {
    if (!selectedTournamentId) return [];
    return roundsByTournamentId[selectedTournamentId] || [];
  }, [roundsByTournamentId, selectedTournamentId]);

  const selectedTournamentStats = useMemo(() => {
    const total = selectedTournamentRounds.length;
    const wins = selectedTournamentRounds.filter((r) =>
      ["2-0", "2-1", "1-0"].includes(r.result)
    ).length;
    const draws = selectedTournamentRounds.filter((r) => r.result === "1-1").length;
    const losses = total - wins - draws;

    return { total, wins, draws, losses };
  }, [selectedTournamentRounds]);

  const selectedTournamentMeta = useMemo(() => {
    if (!selectedTournament?.location) return null;
    return locationMeta[selectedTournament.location] || null;
  }, [selectedTournament, locationMeta]);

  const selectedTournamentDeck = useMemo(() => {
    if (!selectedTournament?.deck_id) return null;
    return deckMap[selectedTournament.deck_id] || null;
  }, [selectedTournament, deckMap]);

  const loadTournaments = async () => {
    try {
      const res = await api.get("/tournaments");
      setTournaments(res.data);
      if (!selectedTournamentId && res.data.length > 0) {
        setSelectedTournamentId(res.data[0].id);
      }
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

  const loadRounds = async () => {
    try {
      const res = await api.get("/rounds");
      setRounds(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTournaments();
    loadDecks();
    loadRounds();
  }, []);

  useEffect(() => {
    if (selectedTournamentId && !tournaments.some((t) => t.id === selectedTournamentId)) {
      setSelectedTournamentId(tournaments[0]?.id ?? null);
    }
  }, [tournaments, selectedTournamentId]);

  useEffect(() => {
    const uniqueLocations = [
      ...new Set(tournaments.map((t) => (t.location || "").trim()).filter(Boolean)),
    ];

    uniqueLocations.forEach((location) => {
      if (locationMeta[location] || loadingLocations[location]) return;

      setLoadingLocations((prev) => ({ ...prev, [location]: true }));

      fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=${encodeURIComponent(
          location
        )}`
      )
        .then((res) => res.json())
        .then((data) => {
          const first = Array.isArray(data) && data.length ? data[0] : null;
          const extracted = extractPlaceData(first, location);

          setLocationMeta((prev) => ({
            ...prev,
            [location]: extracted,
          }));
        })
        .catch((err) => {
          console.error("Erreur géocodage :", err);
          setLocationMeta((prev) => ({
            ...prev,
            [location]: {
              placeName: location,
              city: "",
              country: "",
              countryCode: "",
              displayName: location,
            },
          }));
        })
        .finally(() => {
          setLoadingLocations((prev) => ({ ...prev, [location]: false }));
        });
    });
  }, [tournaments, locationMeta, loadingLocations]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEventTypeChange = (eventType) => {
    setForm((prev) => ({
      ...prev,
      event_type: eventType,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...form,
      date: form.date || null,
      location: form.location || null,
      status: form.status || "ongoing",
      final_standing: form.final_standing || null,
      notes: form.notes || null,
      deck_id: form.deck_id ? Number(form.deck_id) : null,
    };

    try {
      if (editingId) {
        await api.put(`/tournaments/${editingId}`, payload);
      } else {
        const res = await api.post("/tournaments", payload);
        if (res?.data?.id) {
          setSelectedTournamentId(res.data.id);
        }
      }

      resetForm();
      await loadTournaments();
      await loadRounds();
    } catch (err) {
      console.error(err);
      alert("Impossible d'enregistrer le tournoi.");
    }
  };

  const handleEdit = (t) => {
    setEditingId(t.id);
    setForm({
      name: t.name || "",
      date: t.date || "",
      location: t.location || "",
      format: t.format || "BO3",
      event_type: t.event_type || "Core",
      status: t.status || "ongoing",
      final_standing: t.final_standing || "",
      notes: t.notes || "",
      deck_id: t.deck_id ? String(t.deck_id) : "",
    });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Voulez-vous vraiment supprimer ce tournoi et ses rounds liés ?");
    if (!ok) return;

    try {
      await api.delete(`/tournaments/${id}`);
      if (editingId === id) resetForm();
      if (selectedTournamentId === id) setSelectedTournamentId(null);
      await loadTournaments();
      await loadRounds();
    } catch (err) {
      console.error(err);
      alert("Impossible de supprimer le tournoi.");
    }
  };

  const handleExportTournament = async () => {
    if (!selectedTournament || !exportRef.current) {
      alert("Aucun tournoi sélectionné.");
      return;
    }

    try {
      setIsExporting(true);

      await new Promise((resolve) => setTimeout(resolve, 200));

      const dataUrl = await htmlToImage.toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#020617",
      });

      const safeName = (selectedTournament.name || "tournoi")
        .replace(/[\\/:*?"<>|]/g, "")
        .replace(/\s+/g, "_");

      const link = document.createElement("a");
      link.download = `${safeName}_report.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export impossible :", err);
      alert("Impossible d'exporter l'image du tournoi.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[420px_minmax(460px,1fr)_minmax(560px,1.2fr)]">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="mb-6 text-4xl font-bold text-white">
          {editingId ? "Modifier un tournoi" : "Créer un tournoi"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Nom"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            required
          />

          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          />

          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="Adresse complète (ex: Paris Expo Porte de Versailles, Paris, France)"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          />

          <div className="space-y-2">
            <div className="text-sm font-medium text-slate-300">Format d'évènement</div>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPES.map((eventType) => {
                const active = form.event_type === eventType;
                return (
                  <button
                    key={eventType}
                    type="button"
                    onClick={() => handleEventTypeChange(eventType)}
                    className={getEventTypeButtonClasses(eventType, active)}
                  >
                    {eventType}
                  </button>
                );
              })}
            </div>
          </div>

          <select
            name="format"
            value={form.format}
            onChange={handleChange}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            {MATCH_FORMATS.map((matchFormat) => (
              <option key={matchFormat} value={matchFormat}>
                {matchFormat}
              </option>
            ))}
          </select>

          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            {TOURNAMENT_STATUS_OPTIONS.map((statusOption) => (
              <option key={statusOption.value} value={statusOption.value}>
                {statusOption.label}
              </option>
            ))}
          </select>

          <select
            name="deck_id"
            value={form.deck_id}
            onChange={handleChange}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            <option value="">Deck joué</option>
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.name}
              </option>
            ))}
          </select>

          <input
            name="final_standing"
            value={form.final_standing}
            onChange={handleChange}
            placeholder="Classement final"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          />

          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Notes"
            rows={6}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
          />

          <div className="flex gap-3">
            <button
              type="submit"
              className="rounded-2xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
            >
              {editingId ? "Mettre à jour" : "Ajouter"}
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

      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <div className="mb-5 flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-4xl font-bold text-white">Tournois</h2>

            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-slate-300">Année</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
              >
                <option value="all">Toutes</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-300">Statut</label>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            >
              <option value="all">Tous</option>
              <option value="ongoing">Actifs</option>
              <option value="finished">Terminés</option>
            </select>
          </div>
        </div>

        <div className="max-h-[820px] space-y-4 overflow-y-auto pr-2">
          {filteredTournaments.length === 0 ? (
            <p className="text-slate-400">Aucun tournoi pour ce filtre.</p>
          ) : (
            filteredTournaments.map((t) => {
              const meta = t.location ? locationMeta[t.location] : null;
              const deck = t.deck_id ? deckMap[t.deck_id] : null;
              const mapsUrl = buildGoogleMapsUrl(t.location);
              const isSelected = selectedTournamentId === t.id;
              const stats = tournamentStatsMap[t.id] || {
                total: 0,
                wins: 0,
                draws: 0,
                losses: 0,
              };

              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTournamentId(t.id)}
                  className={[
                    "cursor-pointer rounded-3xl border bg-slate-950/60 p-5 transition",
                    isSelected
                      ? "border-violet-500/50 ring-1 ring-violet-500/40"
                      : "border-slate-800 hover:border-slate-700",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 text-4xl font-bold leading-none text-white">
                        {t.name}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-base text-slate-300">
                        <span>{t.date || "Sans date"}</span>
                        <span>•</span>
                        <span>{t.format}</span>
                        <span>•</span>
                        <span className="font-bold text-emerald-300">{stats.wins}</span>
                        <span className="text-slate-500">-</span>
                        <span className="font-bold text-blue-300">{stats.draws}</span>
                        <span className="text-slate-500">-</span>
                        <span className="font-bold text-red-300">{stats.losses}</span>
                      </div>

                      <div className="mt-3">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getEventTypeBadgeClasses(
                            t.event_type || "Core"
                          )}`}
                        >
                          {t.event_type || "Core"}
                        </span>
                      </div>

                      {t.location && (
                        <div className="mt-4">
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex max-w-full flex-col rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sky-200 transition hover:bg-sky-500/20"
                            title="Ouvrir dans Google Maps"
                          >
                            <span className="inline-flex items-center gap-2 text-base font-semibold">
                              <FlagIcon
                                countryCode={meta?.countryCode}
                                countryName={meta?.country}
                              />
                              {meta?.placeName || t.location}
                            </span>

                            <span className="text-sm text-sky-100/90">
                              {[meta?.city, meta?.country].filter(Boolean).join(", ") || t.location}
                            </span>
                          </a>
                        </div>
                      )}

                      {deck && (
                        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3">
                          <div className="mb-2 text-sm font-semibold text-white">
                            Deck joué : {deck.name}
                          </div>
                          <ColorPills colors={stringToColorsArray(deck.colors || "")} size="sm" />
                        </div>
                      )}

                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div className="text-base text-slate-400">
                          Classement: {t.final_standing || "—"}
                        </div>

                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClasses(
                            t.status || "ongoing"
                          )}`}
                        >
                          {getStatusLabel(t.status || "ongoing")}
                        </span>
                      </div>

                      {t.notes && (
                        <div className="mt-2 text-sm text-slate-500">Note : {t.notes}</div>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(t);
                        }}
                        className="rounded-xl border border-amber-500/30 px-3 py-2 text-amber-400 hover:bg-amber-500/10"
                        title="Modifier le tournoi"
                      >
                        ✏️
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(t.id);
                        }}
                        className="rounded-xl border border-red-500/30 px-3 py-2 text-red-400 hover:bg-red-500/10"
                        title="Supprimer le tournoi"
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

      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        {!selectedTournament ? (
          <div className="flex h-full min-h-[820px] items-center justify-center text-center text-lg text-slate-400">
            Sélectionne un tournoi pour voir le récap des rondes.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-4xl font-bold text-white">{selectedTournament.name}</div>
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClasses(
                      selectedTournament.status || "ongoing"
                    )}`}
                  >
                    {getStatusLabel(selectedTournament.status || "ongoing")}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-base text-slate-300">
                  <span>{selectedTournament.date || "Sans date"}</span>
                  <span>•</span>
                  <span>{selectedTournament.format}</span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${getEventTypeBadgeClasses(
                      selectedTournament.event_type || "Core"
                    )}`}
                  >
                    {selectedTournament.event_type || "Core"}
                  </span>
                </div>
              </div>

              <button
                onClick={handleExportTournament}
                disabled={isExporting}
                className="rounded-2xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isExporting ? "Export..." : "Export image"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="text-sm text-slate-400">Rounds</div>
                <div className="text-3xl font-bold text-white">{selectedTournamentStats.total}</div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="text-sm text-slate-400">Victoires</div>
                <div className="text-3xl font-bold text-emerald-300">
                  {selectedTournamentStats.wins}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="text-sm text-slate-400">Nuls</div>
                <div className="text-3xl font-bold text-blue-300">
                  {selectedTournamentStats.draws}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="text-sm text-slate-400">Défaites</div>
                <div className="text-3xl font-bold text-red-300">
                  {selectedTournamentStats.losses}
                </div>
              </div>
            </div>

            <div className="max-h-[560px] space-y-4 overflow-y-auto pr-2">
              {selectedTournamentRounds.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-slate-400">
                  Aucune ronde liée à ce tournoi.
                </div>
              ) : (
                selectedTournamentRounds.map((round) => (
                  <RoundCard key={round.id} round={round} />
                ))
              )}
            </div>

            <div className="fixed left-[-99999px] top-0 z-[-1]">
              <div
                ref={exportRef}
                className="w-[1080px] bg-slate-950 p-10 text-white"
              >
                <div className="space-y-8">
                  <div className="border-b border-slate-800 pb-6">
                    <div className="text-5xl font-bold leading-tight text-white">
                      {selectedTournament.name}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-2xl text-slate-300">
                      <span>{selectedTournament.date || "Sans date"}</span>
                      <span>•</span>
                      <span>{selectedTournament.format}</span>
                      <span
                        className={`inline-flex rounded-full border px-4 py-2 text-sm font-semibold ${getEventTypeBadgeClasses(
                          selectedTournament.event_type || "Core"
                        )}`}
                      >
                        {selectedTournament.event_type || "Core"}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-4 py-2 text-sm font-semibold ${getStatusBadgeClasses(
                          selectedTournament.status || "ongoing"
                        )}`}
                      >
                        {getStatusLabel(selectedTournament.status || "ongoing")}
                      </span>
                    </div>

                    {(selectedTournamentMeta?.placeName || selectedTournament.location) && (
                      <div className="mt-4 flex items-center gap-3 text-xl text-slate-300">
                        <FlagIcon
                          countryCode={selectedTournamentMeta?.countryCode}
                          countryName={selectedTournamentMeta?.country}
                        />
                        <span>
                          {selectedTournamentMeta?.placeName || selectedTournament.location}
                          {selectedTournamentMeta?.city || selectedTournamentMeta?.country
                            ? ` • ${[selectedTournamentMeta?.city, selectedTournamentMeta?.country]
                                .filter(Boolean)
                                .join(", ")}`
                            : ""}
                        </span>
                      </div>
                    )}

                    <div className="mt-6 grid grid-cols-4 gap-4">
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                        <div className="text-sm text-slate-400">Rounds</div>
                        <div className="mt-2 text-4xl font-bold text-white">
                          {selectedTournamentStats.total}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                        <div className="text-sm text-slate-400">Victoires</div>
                        <div className="mt-2 text-4xl font-bold text-emerald-300">
                          {selectedTournamentStats.wins}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                        <div className="text-sm text-slate-400">Nuls</div>
                        <div className="mt-2 text-4xl font-bold text-blue-300">
                          {selectedTournamentStats.draws}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                        <div className="text-sm text-slate-400">Défaites</div>
                        <div className="mt-2 text-4xl font-bold text-red-300">
                          {selectedTournamentStats.losses}
                        </div>
                      </div>
                    </div>

                    {selectedTournamentDeck && (
                      <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                        <div className="mb-2 text-lg font-semibold text-white">
                          Deck joué : {selectedTournamentDeck.name}
                        </div>
                        <ColorPills
                          colors={stringToColorsArray(selectedTournamentDeck.colors || "")}
                          size="sm"
                        />
                      </div>
                    )}

                    <div className="mt-6 text-lg text-slate-400">
                      Classement : {selectedTournament.final_standing || "—"}
                    </div>

                    {selectedTournament.notes && (
                      <div className="mt-2 text-base text-slate-500">
                        Note : {selectedTournament.notes}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {selectedTournamentRounds.length === 0 ? (
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-slate-400">
                        Aucune ronde liée à ce tournoi.
                      </div>
                    ) : (
                      selectedTournamentRounds.map((round) => (
                        <RoundCard
                          key={`export-${round.id}`}
                          round={round}
                          exportMode
                        />
                      ))
                    )}
                  </div>

                  <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-slate-500">
                    Zone deck visuel à venir
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}