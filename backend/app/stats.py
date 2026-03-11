from collections import defaultdict
from sqlalchemy.orm import Session
from . import models


WIN_RESULTS = {"2-0", "2-1"}
LOSS_RESULTS = {"0-2", "1-2"}
DRAW_RESULTS = {"1-1"}


def is_win(result: str) -> bool:
    return result in WIN_RESULTS


def is_loss(result: str) -> bool:
    return result in LOSS_RESULTS


def compute_dashboard(db: Session):
    rounds = db.query(models.Round).all()
    total = len(rounds)
    wins = sum(1 for r in rounds if is_win(r.result))
    losses = sum(1 for r in rounds if is_loss(r.result))
    draws = sum(1 for r in rounds if r.result in DRAW_RESULTS)

    otp_rounds = [r for r in rounds if r.play_draw == "OTP"]
    otd_rounds = [r for r in rounds if r.play_draw == "OTD"]
    bo1_rounds = [r for r in rounds if r.format == "BO1"]
    bo3_rounds = [r for r in rounds if r.format == "BO3"]

    def rate(items):
        return round(sum(1 for r in items if is_win(r.result)) / len(items) * 100, 1) if items else 0.0

    return {
        "matches": total,
        "wins": wins,
        "losses": losses,
        "draws": draws,
        "winrate": rate(rounds),
        "otp_winrate": rate(otp_rounds),
        "otd_winrate": rate(otd_rounds),
        "bo1_winrate": rate(bo1_rounds),
        "bo3_winrate": rate(bo3_rounds),
    }


def compute_matchup_heatmap(db: Session):
    rounds = db.query(models.Round).all()
    grouped = defaultdict(lambda: {"games": 0, "wins": 0})
    for r in rounds:
        item = grouped[r.opponent_archetype]
        item["games"] += 1
        if is_win(r.result):
            item["wins"] += 1

    heatmap = []
    for archetype, data in sorted(grouped.items()):
        heatmap.append({
            "archetype": archetype,
            "games": data["games"],
            "wins": data["wins"],
            "winrate": round((data["wins"] / data["games"] * 100), 1) if data["games"] else 0.0,
        })
    return heatmap


def compute_trend(db: Session):
    rounds = db.query(models.Round).order_by(models.Round.created_at.asc()).all()
    trend = []
    wins = 0
    for idx, r in enumerate(rounds, start=1):
        if is_win(r.result):
            wins += 1
        trend.append({"label": f"M{idx}", "winrate": round(wins / idx * 100, 1)})
    return trend
