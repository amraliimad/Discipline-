import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, timedelta

from database import engine, SessionLocal
import models
from routers import habits, focus
from routers.habits import HABITS
from routers.focus import DEFAULT_CATEGORIES
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="LifeOS API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(habits.router)
app.include_router(focus.router)


@app.get("/dashboard/weekly")
def weekly_dashboard():
    db = SessionLocal()
    try:
        today = date.today()
        week_start = today - timedelta(days=today.weekday())

        week_habits = db.query(models.Habit).filter(
            models.Habit.date >= week_start,
            models.Habit.date <= today,
        ).all()

        habit_summary = {}
        for name in HABITS:
            done = sum(1 for h in week_habits if h.habit_name == name and h.done)
            total = sum(1 for h in week_habits if h.habit_name == name)
            habit_summary[name] = {
                "done": done,
                "total": total,
                "rate": round(done / max(total, 1) * 100),
            }

        week_focus = db.query(models.FocusTime).filter(
            models.FocusTime.date >= week_start,
            models.FocusTime.date <= today,
        ).all()

        focus_summary = {
            c: round(sum(e.hours for e in week_focus if e.category == c), 1)
            for c in DEFAULT_CATEGORIES
        }

        return {
            "week_start": week_start.isoformat(),
            "week_end": today.isoformat(),
            "habits": habit_summary,
            "focus": focus_summary,
            "total_focus_hours": round(sum(focus_summary.values()), 1),
        }
    finally:
        db.close()


@app.get("/")
def root():
    return {"status": "LifeOS running", "docs": "/docs"}