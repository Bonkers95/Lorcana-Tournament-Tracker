from datetime import datetime, date

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Deck(Base):
    __tablename__ = "decks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    colors: Mapped[str] = mapped_column(String(80), nullable=False)
    current_version_label: Mapped[str | None] = mapped_column(String(30), nullable=True)
    dreamborn_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    versions: Mapped[list["DeckVersion"]] = relationship(
        "DeckVersion",
        back_populates="deck",
        cascade="all, delete-orphan",
    )
    tournaments: Mapped[list["Tournament"]] = relationship(
        "Tournament",
        back_populates="deck",
    )


class DeckVersion(Base):
    __tablename__ = "deck_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    deck_id: Mapped[int] = mapped_column(
        ForeignKey("decks.id", ondelete="CASCADE"),
        nullable=False,
    )
    version_label: Mapped[str] = mapped_column(String(30), nullable=False)
    dreamborn_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    deck: Mapped["Deck"] = relationship("Deck", back_populates="versions")


class Tournament(Base):
    __tablename__ = "tournaments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    date: Mapped[date | None] = mapped_column(Date, nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    format: Mapped[str] = mapped_column(String(10), default="BO3")
    event_type: Mapped[str] = mapped_column(String(30), default="Core")
    status: Mapped[str] = mapped_column(String(20), default="ongoing")
    final_standing: Mapped[str | None] = mapped_column(String(50), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    deck_id: Mapped[int | None] = mapped_column(
        ForeignKey("decks.id"),
        nullable=True,
    )

    deck: Mapped["Deck | None"] = relationship("Deck", back_populates="tournaments")
    rounds: Mapped[list["Round"]] = relationship(
        "Round",
        back_populates="tournament",
        cascade="all, delete-orphan",
    )


class Round(Base):
    __tablename__ = "rounds"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    tournament_id: Mapped[int | None] = mapped_column(
        ForeignKey("tournaments.id", ondelete="CASCADE"),
        nullable=True,
    )
    opponent: Mapped[str | None] = mapped_column(String(150), nullable=True)
    opponent_archetype: Mapped[str | None] = mapped_column(String(120), nullable=True)
    result: Mapped[str] = mapped_column(String(10), nullable=False)
    play_draw: Mapped[str | None] = mapped_column(String(3), nullable=True)
    lore_for: Mapped[int] = mapped_column(Integer, default=0)
    lore_against: Mapped[int] = mapped_column(Integer, default=0)
    turns: Mapped[int | None] = mapped_column(Integer, nullable=True)
    format: Mapped[str] = mapped_column(String(10), default="BO3")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    training: Mapped[bool] = mapped_column(Boolean, default=False)
    noshow: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    tournament: Mapped["Tournament | None"] = relationship("Tournament", back_populates="rounds")