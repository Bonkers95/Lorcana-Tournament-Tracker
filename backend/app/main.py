import csv
import io
import os

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from . import models, schemas, stats

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Lorcana Tracker API", version="1.0.0")

origins = os.getenv(
    "CORS_ORIGINS",
    "http://192.168.1.100:3010,http://localhost:3010,http://127.0.0.1:3010",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/decks", response_model=list[schemas.DeckRead])
def list_decks(db: Session = Depends(get_db)):
    return db.query(models.Deck).order_by(models.Deck.created_at.desc()).all()


@app.post("/decks", response_model=schemas.DeckRead)
def create_deck(payload: schemas.DeckCreate, db: Session = Depends(get_db)):
    item = models.Deck(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.put("/decks/{deck_id}", response_model=schemas.DeckRead)
def update_deck(deck_id: int, payload: schemas.DeckCreate, db: Session = Depends(get_db)):
    deck = db.get(models.Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck introuvable")

    for key, value in payload.model_dump().items():
        setattr(deck, key, value)

    db.commit()
    db.refresh(deck)
    return deck


@app.delete("/decks/{deck_id}")
def delete_deck(deck_id: int, db: Session = Depends(get_db)):
    deck = db.get(models.Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck introuvable")

    db.query(models.DeckVersion).filter(models.DeckVersion.deck_id == deck_id).delete()

    tournaments = db.query(models.Tournament).filter(models.Tournament.deck_id == deck_id).all()
    for tournament in tournaments:
        tournament.deck_id = None

    db.delete(deck)
    db.commit()
    return {"success": True, "message": "Deck supprimé"}


@app.get("/deck-versions", response_model=list[schemas.DeckVersionRead])
def list_deck_versions(db: Session = Depends(get_db)):
    return db.query(models.DeckVersion).order_by(models.DeckVersion.created_at.desc()).all()


@app.post("/deck-versions", response_model=schemas.DeckVersionRead)
def create_deck_version(payload: schemas.DeckVersionCreate, db: Session = Depends(get_db)):
    deck = db.get(models.Deck, payload.deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck introuvable")

    item = models.DeckVersion(**payload.model_dump())
    db.add(item)
    deck.current_version_label = payload.version_label

    db.commit()
    db.refresh(item)
    return item


@app.put("/deck-versions/{version_id}", response_model=schemas.DeckVersionRead)
def update_deck_version(version_id: int, payload: schemas.DeckVersionCreate, db: Session = Depends(get_db)):
    item = db.get(models.DeckVersion, version_id)
    if not item:
        raise HTTPException(status_code=404, detail="Version introuvable")

    deck = db.get(models.Deck, payload.deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck introuvable")

    for key, value in payload.model_dump().items():
        setattr(item, key, value)

    deck.current_version_label = payload.version_label

    db.commit()
    db.refresh(item)
    return item


@app.delete("/deck-versions/{version_id}")
def delete_deck_version(version_id: int, db: Session = Depends(get_db)):
    item = db.get(models.DeckVersion, version_id)
    if not item:
        raise HTTPException(status_code=404, detail="Version introuvable")

    db.delete(item)
    db.commit()
    return {"success": True, "message": "Version supprimée"}


@app.get("/tournaments", response_model=list[schemas.TournamentRead])
def list_tournaments(db: Session = Depends(get_db)):
    return db.query(models.Tournament).order_by(models.Tournament.date.desc().nullslast()).all()


@app.post("/tournaments", response_model=schemas.TournamentRead)
def create_tournament(payload: schemas.TournamentCreate, db: Session = Depends(get_db)):
    item = models.Tournament(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.put("/tournaments/{tournament_id}", response_model=schemas.TournamentRead)
def update_tournament(tournament_id: int, payload: schemas.TournamentCreate, db: Session = Depends(get_db)):
    tournament = db.get(models.Tournament, tournament_id)
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    for key, value in payload.model_dump().items():
        setattr(tournament, key, value)

    db.commit()
    db.refresh(tournament)
    return tournament


@app.delete("/tournaments/{tournament_id}")
def delete_tournament(tournament_id: int, db: Session = Depends(get_db)):
    tournament = db.get(models.Tournament, tournament_id)
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    db.query(models.Round).filter(models.Round.tournament_id == tournament_id).delete()
    db.delete(tournament)
    db.commit()
    return {"success": True, "message": "Tournoi supprimé"}


@app.get("/rounds", response_model=list[schemas.RoundRead])
def list_rounds(db: Session = Depends(get_db)):
    return db.query(models.Round).order_by(models.Round.created_at.desc()).all()


@app.post("/rounds", response_model=schemas.RoundRead)
def create_round(payload: schemas.RoundCreate, db: Session = Depends(get_db)):
    if payload.tournament_id is not None:
      tournament = db.get(models.Tournament, payload.tournament_id)
      if not tournament:
          raise HTTPException(status_code=404, detail="Tournoi introuvable")

      if tournament.status == "finished":
          raise HTTPException(
              status_code=400,
              detail="Impossible d'ajouter une ronde à un tournoi terminé",
          )

    item = models.Round(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.put("/rounds/{round_id}", response_model=schemas.RoundRead)
def update_round(round_id: int, payload: schemas.RoundCreate, db: Session = Depends(get_db)):
    round_item = db.get(models.Round, round_id)
    if not round_item:
        raise HTTPException(status_code=404, detail="Round introuvable")

    if payload.tournament_id is not None:
        tournament = db.get(models.Tournament, payload.tournament_id)
        if not tournament:
            raise HTTPException(status_code=404, detail="Tournoi introuvable")

        if tournament.status == "finished":
            raise HTTPException(
                status_code=400,
                detail="Impossible de modifier une ronde sur un tournoi terminé",
            )

    for key, value in payload.model_dump().items():
        setattr(round_item, key, value)

    db.commit()
    db.refresh(round_item)
    return round_item


@app.delete("/rounds/{round_id}")
def delete_round(round_id: int, db: Session = Depends(get_db)):
    round_item = db.get(models.Round, round_id)
    if not round_item:
        raise HTTPException(status_code=404, detail="Round introuvable")

    db.delete(round_item)
    db.commit()
    return {"success": True, "message": "Round supprimé"}


@app.get("/stats/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    return stats.compute_dashboard(db)


@app.get("/stats/heatmap")
def get_heatmap(db: Session = Depends(get_db)):
    return stats.compute_matchup_heatmap(db)


@app.get("/stats/trend")
def get_trend(db: Session = Depends(get_db)):
    return stats.compute_trend(db)


@app.get("/export/rounds.csv")
def export_rounds_csv(db: Session = Depends(get_db)):
    rows = db.query(models.Round).order_by(models.Round.created_at.desc()).all()
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Opponent",
            "Archetype",
            "Result",
            "OTP_OTD",
            "Lore",
            "Turns",
            "Format",
            "Training",
            "NoShow",
            "CreatedAt",
        ]
    )

    for r in rows:
        writer.writerow([
            r.opponent,
            r.opponent_archetype,
            r.result,
            r.play_draw,
            f"{r.lore_for}-{r.lore_against}",
            r.turns,
            r.format,
            r.training,
            r.noshow,
            r.created_at.isoformat(),
        ])

    buffer.seek(0)
    headers = {"Content-Disposition": "attachment; filename=lorcana_rounds.csv"}
    return StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv", headers=headers)