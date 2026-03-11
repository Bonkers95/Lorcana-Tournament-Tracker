from datetime import date as dt_date, datetime
from pydantic import BaseModel, Field


class DeckBase(BaseModel):
    name: str
    colors: str
    current_version_label: str | None = None
    dreamborn_url: str | None = None
    notes: str | None = None


class DeckCreate(DeckBase):
    pass


class DeckRead(DeckBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class DeckVersionBase(BaseModel):
    deck_id: int
    version_label: str
    dreamborn_url: str | None = None
    notes: str | None = None


class DeckVersionCreate(DeckVersionBase):
    pass


class DeckVersionRead(DeckVersionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class TournamentBase(BaseModel):
    name: str
    date: dt_date | None = None
    location: str | None = None
    format: str = "BO3"
    event_type: str = "Core"
    status: str = "ongoing"
    final_standing: str | None = None
    notes: str | None = None
    deck_id: int | None = None


class TournamentCreate(TournamentBase):
    pass


class TournamentRead(TournamentBase):
    id: int

    class Config:
        from_attributes = True


class RoundBase(BaseModel):
    tournament_id: int | None = None
    opponent: str | None = None
    opponent_archetype: str | None = Field(default=None, description="Ex: Ruby / Sapphire")
    result: str
    play_draw: str | None = None
    lore_for: int = 0
    lore_against: int = 0
    turns: int | None = None
    format: str = "BO3"
    notes: str | None = None
    training: bool = False
    noshow: bool = False


class RoundCreate(RoundBase):
    pass


class RoundRead(RoundBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True