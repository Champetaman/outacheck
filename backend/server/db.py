from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, Index, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Snapshot(Base):
    __tablename__ = "snapshots"
    source: Mapped[str] = mapped_column(String(40), primary_key=True)
    observed: Mapped[datetime] = mapped_column(DateTime(timezone=True), primary_key=True)
    published: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    data: Mapped[dict[str, Any]] = mapped_column(JSON)


class Record(Base):
    __tablename__ = "incidents"
    __table_args__ = (Index("ix_source_started", "source", "started"),)
    source: Mapped[str] = mapped_column(String(40), primary_key=True)
    key: Mapped[str] = mapped_column(String(40), primary_key=True)
    started: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    published: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    observed: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    data: Mapped[dict[str, Any]] = mapped_column(JSON)
