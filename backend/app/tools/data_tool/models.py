"""
ParcelPilot AI Data Tool — SQLAlchemy Models

Defines relational data models for Account, Order, and Ticket entities.
"""

from datetime import datetime
from sqlalchemy import Column, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from .db import Base

class Account(Base):
    __tablename__ = "accounts"

    account_id = Column(String(50), primary_key=True, index=True)
    customer_name = Column(String(100), nullable=False, index=True)
    support_tier = Column(String(50), nullable=False)
    contract_status = Column(String(50), nullable=False, default="Active")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    orders = relationship("Order", back_populates="account", cascade="all, delete-orphan")
    tickets = relationship("Ticket", back_populates="account", cascade="all, delete-orphan")

class Order(Base):
    __tablename__ = "orders"

    order_id = Column(String(50), primary_key=True, index=True)
    account_id = Column(String(50), ForeignKey("accounts.account_id"), nullable=False, index=True)
    status = Column(String(50), nullable=False)
    carrier = Column(String(100), nullable=True)
    pickup_time = Column(DateTime, nullable=True)
    delivery_time = Column(DateTime, nullable=True)
    exceptions = Column(Text, nullable=True)
    cancellation_fee_standard = Column(Float, default=45.0)

    # Relationships
    account = relationship("Account", back_populates="orders")
    tickets = relationship("Ticket", back_populates="order")

class Ticket(Base):
    __tablename__ = "tickets"

    ticket_id = Column(String(50), primary_key=True, index=True)
    account_id = Column(String(50), ForeignKey("accounts.account_id"), nullable=False, index=True)
    order_id = Column(String(50), ForeignKey("orders.order_id"), nullable=True, index=True)
    severity = Column(String(20), nullable=False)
    sla_deadline = Column(DateTime, nullable=False)
    status = Column(String(50), nullable=False)
    assigned_team = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    account = relationship("Account", back_populates="tickets")
    order = relationship("Order", back_populates="tickets")
