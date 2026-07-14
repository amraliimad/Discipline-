from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta
from pydantic import BaseModel
import models
from database import get_db

router = APIRouter(prefix="/habits", tags=["habits"])

HABITS = [
    "Quran Ward",
    "Quran Memorization",
    "English",
    "Qiyam Al-Layl",
    "Reading",
    "Practice",
    "Freelance",
    "The Variable",
]


class HabitLogIn(BaseModel):
    date: date
    habit_name: str
    done: bool


@router.post("/log")
def log_habit(payload: HabitLogIn, db: Session = Depends(get_db)):
    row = db.query(models.Habit).filter(
        models.Habit.date == payload.date,
        models.Habit.habit_name == payload.habit_name,
    ).first()
    if row:
        row.done = payload.done
    else:
        db.add(models.Habit(**payload.model_dump()))
    db.commit()
    return {"status": "ok"}


@router.get("/today")
def get_today(db: Session = Depends(get_db)):
    today = date.today()
    rows = db.query(models.Habit).filter(models.Habit.date == today).all()
    done_map = {r.habit_name: r.done for r in rows}
    return [{"habit_name": h, "done": done_map.get(h)} for h in HABITS]


@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    today = date.today()
    week_start = today - timedelta(days=today.weekday())

    week_rows = db.query(models.Habit).filter(
        models.Habit.date >= week_start,
        models.Habit.date <= today,
    ).all()

    weekly, streaks = {}, {}

    for name in HABITS:
        habit_week = [r for r in week_rows if r.habit_name == name]
        done_count = sum(1 for r in habit_week if r.done)
        total = len(habit_week)
        weekly[name] = {
            "done": done_count,
            "total": total,
            "rate": round(done_count / max(total, 1) * 100),
        }

        all_logs = (
            db.query(models.Habit)
            .filter(models.Habit.habit_name == name)
            .order_by(models.Habit.date.desc())
            .all()
        )

        # current streak
        current = 0
        check = today
        for r in all_logs:
            if r.date == check and r.done:
                current += 1
                check -= timedelta(days=1)
            elif r.date == check:
                break
            elif r.date < check:
                break

        # max streak
        done_dates = sorted(r.date for r in all_logs if r.done)
        max_s, run = 0, 0
        for i, d in enumerate(done_dates):
            run = run + 1 if i and (d - done_dates[i - 1]).days == 1 else 1
            max_s = max(max_s, run)

        streaks[name] = {"current": current, "max": max_s}

    return {"weekly": weekly, "streaks": streaks}