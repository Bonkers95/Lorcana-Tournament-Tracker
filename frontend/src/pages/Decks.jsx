import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import ColorSelector, {
  ColorPills,
  colorsArrayToString,
  stringToColorsArray,
} from "../components/ColorSelector";

export default function Decks() {
  const [decks, setDecks] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [selectedDeckId, setSelectedDeckId] = useState(null);

  const emptyDeckForm = {
    name: "",
    colors: [],
    current_version_label: "",
    dreamborn_url: "",
    notes: "",
  };

  const [deckForm, setDeckForm] = useState(emptyDeckForm);

  const loadDecks = async () => {
    try {
      const res = await api.get("/decks");
      const deckList = Array.isArray(res.data) ? res.data : [];
      setDecks(deckList);

      setSelectedDeckId((prev) => {
        if (prev && deckList.some((deck) => deck.id === prev)) {
          return prev;
        }
        return deckList.length > 0 ? deckList[0].id : null;
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDecks();
  }, []);

  const handleDeckChange = (e) => {
    const { name, value } = e.target;
    setDeckForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetDeckForm = () => {
    setDeckForm(emptyDeckForm);
    setEditingId(null);
  };

  const submitDeck = async (e) => {
    e.preventDefault();

    const payload = {
      ...deckForm,
      colors: colorsArrayToString(deckForm.colors),
      current_version_label: deckForm.current_version_label || null,
      dreamborn_url: deckForm.dreamborn_url || null,
      notes: deckForm.notes || null,
    };

    if (!payload.name.trim()) {
      alert("Merci de renseigner le nom du deck.");
      return;
    }

    if (!payload.colors.trim()) {
      alert("Merci de sélectionner au moins une couleur.");
      return;
    }

    try {
      if (editingId) {
        await api.put(`/decks/${editingId}`, payload);
      } else {
        await api.post("/decks", payload);
      }

      resetDeckForm();
      await loadDecks();
    } catch (err) {
      console.error(err);
      alert("Impossible d'enregistrer le deck.");
    }
  };

  const handleEdit = (deck) => {
    setEditingId(deck.id);
    setSelectedDeckId(deck.id);
    setDeckForm({
      name: deck.name || "",
      colors: stringToColorsArray(deck.colors || ""),
      current_version_label: deck.current_version_label || "",
      dreamborn_url: deck.dreamborn_url || "",
      notes: deck.notes || "",
    });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Voulez-vous vraiment supprimer ce deck ?");
    if (!ok) return;

    try {
      await api.delete(`/decks/${id}`);

      if (editingId === id) {
        resetDeckForm();
      }

      await loadDecks();
    } catch (err) {
      console.error(err);
      alert("Impossible de supprimer le deck.");
    }
  };

  const selectedDeck = useMemo(() => {
    return decks.find((deck) => deck.id === selectedDeckId) || null;
  }, [decks, selectedDeckId]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* FORMULAIRE */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
          <h2 className="mb-6 text-4xl font-bold text-white">
            {editingId ? "Modifier un deck" : "Ajouter un deck"}
          </h2>

          <form onSubmit={submitDeck} className="space-y-4">
            <input
              name="name"
              value={deckForm.name}
              onChange={handleDeckChange}
              placeholder="Nom du deck"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
              required
            />

            <ColorSelector
              value={deckForm.colors}
              onChange={(colors) =>
                setDeckForm((prev) => ({
                  ...prev,
                  colors,
                }))
              }
              max={2}
              label="Couleurs du deck"
            />

            <input
              name="current_version_label"
              value={deckForm.current_version_label}
              onChange={handleDeckChange}
              placeholder="Version courante"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            />

            <input
              name="dreamborn_url"
              value={deckForm.dreamborn_url}
              onChange={handleDeckChange}
              placeholder="Lien Dreamborn"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            />

            <textarea
              name="notes"
              value={deckForm.notes}
              onChange={handleDeckChange}
              placeholder="Notes"
              rows={5}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none"
            />

            <div className="flex gap-3">
              <button
                type="submit"
                className="rounded-2xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
              >
                {editingId ? "Mettre à jour" : "Enregistrer"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetDeckForm}
                  className="rounded-2xl border border-slate-600 px-6 py-3 font-semibold text-white transition hover:bg-slate-800"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        </div>

        {/* APERCU */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
          <h2 className="mb-5 text-4xl font-bold text-white">Aperçu du deck</h2>

          {!selectedDeck ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/40 p-6 text-slate-400">
              Aucun deck sélectionné.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="mb-2 text-2xl font-semibold text-white">
                  {selectedDeck.name}
                </div>

                <div className="mb-3">
                  <ColorPills colors={stringToColorsArray(selectedDeck.colors || "")} />
                </div>

                <div className="space-y-2 text-sm text-slate-300">
                  <div>
                    <span className="text-slate-400">Version :</span>{" "}
                    {selectedDeck.current_version_label || "—"}
                  </div>

                  <div className="break-all">
                    <span className="text-slate-400">Dreamborn :</span>{" "}
                    {selectedDeck.dreamborn_url ? (
                      <a
                        href={selectedDeck.dreamborn_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 underline hover:text-sky-300"
                      >
                        Ouvrir le deck
                      </a>
                    ) : (
                      "Aucun lien"
                    )}
                  </div>

                  {selectedDeck.notes && (
                    <div>
                      <span className="text-slate-400">Notes :</span>{" "}
                      {selectedDeck.notes}
                    </div>
                  )}
                </div>
              </div>

              {selectedDeck.dreamborn_url && (
                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60">
                  <iframe
                    src={selectedDeck.dreamborn_url}
                    title={`Aperçu Dreamborn - ${selectedDeck.name}`}
                    className="h-[720px] w-full bg-slate-950"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* LISTE DES DECKS */}
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="mb-5 text-4xl font-bold text-white">Decks</h2>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {decks.length === 0 ? (
            <p className="text-slate-400">Aucun deck enregistré.</p>
          ) : (
            decks.map((deck) => {
              const isSelected = selectedDeckId === deck.id;

              return (
                <div
                  key={deck.id}
                  onClick={() => setSelectedDeckId(deck.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? "border-violet-500 bg-violet-950/20 shadow-lg shadow-violet-900/20"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="mb-2 text-2xl font-semibold text-white">
                        {deck.name}
                      </div>

                      <div className="mb-3">
                        <ColorPills colors={stringToColorsArray(deck.colors || "")} />
                      </div>

                      <div className="text-sm text-slate-400">
                        Version: {deck.current_version_label || "—"}
                      </div>

                      {deck.dreamborn_url && (
                        <div className="mt-2 text-sm text-sky-400">
                          Lien Dreamborn enregistré
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(deck);
                        }}
                        className="rounded-xl border border-amber-500/30 px-3 py-2 text-amber-400 hover:bg-amber-500/10"
                      >
                        ✏️
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(deck.id);
                        }}
                        className="rounded-xl border border-red-500/30 px-3 py-2 text-red-400 hover:bg-red-500/10"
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