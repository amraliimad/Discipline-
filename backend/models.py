from sqlalchemy import Column, Integer, String, Boolean, Date
from database import Base


class Category(Base):
    __tablename__ = "categories"
    id       = Column(Integer, primary_key=True, index=True)
    name     = Column(String, unique=True, nullable=False)
    hidden   = Column(Boolean, default=False)
    position = Column(Integer, default=0)


class Habit(Base):
    __tablename__ = "habits"
    id         = Column(Integer, primary_key=True, index=True)
    date       = Column(Date, index=True, nullable=False)
    habit_name = Column(String, index=True, nullable=False)
    done       = Column(Boolean, default=False)


class FocusTime(Base):
    __tablename__ = "focus_time"
    id       = Column(Integer, primary_key=True, index=True)
    date     = Column(Date, index=True, nullable=False)
    category = Column(String, nullable=False)
    minutes  = Column(Integer, default=0)   # stored as minutes (int)