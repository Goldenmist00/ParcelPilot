"""
ParcelPilot AI Action Tool — SQLAlchemy Persistence Models

Defines database models for pending actions, state transition audit logs,
escalations, and follow-up tasks.
"""

from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Integer
from sqlalchemy.orm import relationship
from tools.data_tool.db import Base

class PendingAction(Base):
    __tablename__ = "pending_actions"

    id = Column(String(36), primary_key=True, index=True)
    action_type = Column(String(50), nullable=False)
    payload = Column(Text, nullable=False)  # JSON serialized string
    status = Column(String(20), nullable=False, default="pending", index=True)  # pending | confirmed | executed | expired | rejected
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    created_by = Column(String(100), default="Agent System")
    investigation_id = Column(String(50), nullable=True, index=True)

    # Relationships
    audit_logs = relationship("ActionAuditLog", back_populates="pending_action", cascade="all, delete-orphan")

class ActionAuditLog(Base):
    __tablename__ = "action_audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    pending_action_id = Column(String(36), ForeignKey("pending_actions.id"), nullable=False, index=True)
    event = Column(String(50), nullable=False)  # prepared | confirmed | executed | rejected | expired
    timestamp = Column(DateTime, default=datetime.utcnow)
    actor = Column(String(100), nullable=False)
    details = Column(Text, nullable=True)

    # Relationship
    pending_action = relationship("PendingAction", back_populates="audit_logs")

class Escalation(Base):
    __tablename__ = "escalations"

    escalation_id = Column(String(50), primary_key=True, index=True)
    ticket_id = Column(String(50), ForeignKey("tickets.ticket_id"), nullable=False, index=True)
    reason = Column(Text, nullable=False)
    priority = Column(String(20), nullable=False)
    assigned_team = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class FollowUpTask(Base):
    __tablename__ = "follow_up_tasks"

    task_id = Column(String(50), primary_key=True, index=True)
    related_ticket_id = Column(String(50), nullable=True)
    related_order_id = Column(String(50), nullable=True)
    description = Column(Text, nullable=False)
    due_date = Column(String(100), nullable=False)
    assigned_to = Column(String(100), nullable=False)
    status = Column(String(50), default="Open")
    created_at = Column(DateTime, default=datetime.utcnow)
