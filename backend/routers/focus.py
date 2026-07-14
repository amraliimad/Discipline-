from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta
from calendar import monthrange
from pydantic import BaseModel
from typing import Optional
import models
from database import get_db

router = APIRouter(prefix="/focus", tags=["focus"])

DEFAULT_CATEGORIES = [
    "University", "Quran Memorization", "English", "Time Management",
    "Math", "Practice", "Reading/Religious Study", "Self Study", "Freelance",
]


def seed_categories(db: Session):
    existing = {c.name for c in db.query(models.Category).all()}
    for i, name in enumerate(DEFAULT_CATEGORIES):
        if name not in existing:
            db.add(models.Category(name=name, position=i))
    if len(existing) < len(DEFAULT_CATEGORIES):
        db.commit()


def week_range(d: date):
    # Week starts Saturday (Python weekday: Mon=0 … Sat=5)
    days_since_sat = (d.weekday() - 5) % 7
    start = d - timedelta(days=days_since_sat)
    return start, start + timedelta(days=6)


# ── Category management ────────────────────────────────────

@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    seed_categories(db)
    cats = db.query(models.Category).order_by(models.Category.position).all()
    return [{"id": c.id, "name": c.name, "hidden": c.hidden} for c in cats]


class CategoryIn(BaseModel):
    name: str

@router.post("/categories")
def add_category(payload: CategoryIn, db: Session = Depends(get_db)):
    existing = db.query(models.Category).filter(models.Category.name == payload.name).first()
    if existing:
        existing.hidden = False
        db.commit()
        return {"status": "restored"}
    count = db.query(models.Category).count()
    db.add(models.Category(name=payload.name.strip(), position=count))
    db.commit()
    return {"status": "created"}


@router.patch("/categories/{name}/toggle-hidden")
def toggle_hidden(name: str, db: Session = Depends(get_db)):
    cat = db.query(models.Category).filter(models.Category.name == name).first()
    if cat:
        cat.hidden = not cat.hidden
        db.commit()
    return {"status": "ok", "hidden": cat.hidden if cat else None}


# ── Logging ────────────────────────────────────────────────

class FocusLogIn(BaseModel):
    date: date
    category: str
    minutes: int

@router.post("/log")
def log_focus(payload: FocusLogIn, db: Session = Depends(get_db)):
    row = db.query(models.FocusTime).filter(
        models.FocusTime.date == payload.date,
        models.FocusTime.category == payload.category,
    ).first()
    mins = max(0, payload.minutes)
    if row:
        row.minutes = mins
    else:
        db.add(models.FocusTime(date=payload.date, category=payload.category, minutes=mins))
    db.commit()
    return {"status": "ok"}


# ── Queries ────────────────────────────────────────────────

def _visible_cats(db):
    seed_categories(db)
    return db.query(models.Category).filter(
        models.Category.hidden == False
    ).order_by(models.Category.position).all()


@router.get("/date/{target_date}")
def get_by_date(target_date: date, db: Session = Depends(get_db)):
    cats = _visible_cats(db)
    rows = db.query(models.FocusTime).filter(models.FocusTime.date == target_date).all()
    mins_map = {r.category: r.minutes for r in rows}
    return [{"category": c.name, "minutes": mins_map.get(c.name, 0)} for c in cats]


@router.get("/today")
def get_today(db: Session = Depends(get_db)):
    return get_by_date(date.today(), db)


@router.get("/weekly")
def get_weekly(ref_date: Optional[str] = None, db: Session = Depends(get_db)):
    d = date.fromisoformat(ref_date) if ref_date else date.today()
    start, end = week_range(d)
    rows = db.query(models.FocusTime).filter(
        models.FocusTime.date >= start,
        models.FocusTime.date <= end,
    ).all()
    cats = db.query(models.Category).order_by(models.Category.position).all()
    totals = {c.name: sum(r.minutes for r in rows if r.category == c.name) for c in cats}
    return {
        "week_start": start.isoformat(),
        "week_end": end.isoformat(),
        "totals": totals,
        "total_minutes": sum(totals.values()),
    }


@router.get("/monthly")
def get_monthly(year: int, month: int, db: Session = Depends(get_db)):
    _, last_day = monthrange(year, month)
    start, end = date(year, month, 1), date(year, month, last_day)
    rows = db.query(models.FocusTime).filter(
        models.FocusTime.date >= start,
        models.FocusTime.date <= end,
    ).all()
    cats = db.query(models.Category).order_by(models.Category.position).all()
    totals = {c.name: sum(r.minutes for r in rows if r.category == c.name) for c in cats}
    return {
        "year": year, "month": month,
        "totals": totals,
        "total_minutes": sum(totals.values()),
    }


@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    return get_weekly(None, db)