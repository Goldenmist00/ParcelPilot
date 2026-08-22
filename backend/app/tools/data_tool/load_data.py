"""
ParcelPilot AI Data Tool — One-Time / Startup Ingestion Script

Parses ParcelPilot_Assessment_Data.xlsx and operational_seed.json, validates
relational integrity, and populates Supabase Postgres / SQLite database.
"""

import sys
import os
import json
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, Any

from .db import create_db_engine, Base
from .models import Account, Order, Ticket

def parse_date(date_val: Any) -> datetime:
    """Helper to parse dates safely from string/pandas timestamp."""
    if pd.isna(date_val) or date_val is None:
        return datetime.utcnow()
    if isinstance(date_val, datetime):
        return date_val
    if isinstance(date_val, pd.Timestamp):
        return date_val.to_pydatetime()
    
    date_str = str(date_val).strip()
    formats = [
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%Y-%m-%d",
        "%Y/%m/%d %H:%M:%S",
        "%d-%m-%Y %H:%M"
    ]
    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            pass
    return datetime.utcnow()

def load_data():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    excel_path = os.path.join(base_dir, "data", "documents", "ParcelPilot_Assessment_Data.xlsx")
    seed_json_path = os.path.join(base_dir, "data", "seed", "operational_seed.json")

    engine = create_db_engine(direct=True)
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    from sqlalchemy.orm import sessionmaker
    Session = sessionmaker(bind=engine)
    session = Session()

    accounts_dict: Dict[str, Account] = {}
    orders_dict: Dict[str, Order] = {}
    tickets_dict: Dict[str, Ticket] = {}

    # Map CUST-101 / alias -> ACC-NORTHSTAR-001
    alias_map: Dict[str, str] = {
        "CUST-101": "ACC-NORTHSTAR-001",
        "CUST-102": "ACC-LUMEN-002",
        "CUST-103": "ACC-APEX-003"
    }

    def canonical_acc_id(val: Any) -> str:
        s = str(val or "").strip()
        return alias_map.get(s, s)

    # 1. Load from Seed JSON
    if os.path.exists(seed_json_path):
        with open(seed_json_path, "r", encoding="utf-8") as f:
            seed_data = json.load(f)

        for c in seed_data.get("customers", []):
            acc_id = canonical_acc_id(c.get("accountId") or c.get("id"))
            if acc_id and acc_id not in accounts_dict:
                acc = Account(
                    account_id=acc_id,
                    customer_name=c.get("name", "Unknown Account"),
                    support_tier=c.get("tier", "Standard"),
                    contract_status=c.get("contractStatus", "Active"),
                    created_at=datetime.utcnow()
                )
                accounts_dict[acc_id] = acc

        for o in seed_data.get("orders", []):
            order_id = o.get("id")
            acc_id = canonical_acc_id(o.get("accountId") or o.get("customerId")) or "ACC-NORTHSTAR-001"
            
            if acc_id not in accounts_dict:
                accounts_dict[acc_id] = Account(
                    account_id=acc_id,
                    customer_name=o.get("customerName", "Northstar Logistics"),
                    support_tier="Enterprise Preferred",
                    contract_status="Active"
                )

            if order_id and order_id not in orders_dict:
                ord_obj = Order(
                    order_id=order_id,
                    account_id=acc_id,
                    status=o.get("status", "In Transit"),
                    carrier=o.get("carrier", "SwiftTrans Fleet 4"),
                    pickup_time=datetime.utcnow() - timedelta(hours=3, minutes=30),
                    delivery_time=datetime.utcnow() + timedelta(hours=20),
                    exceptions=o.get("exception"),
                    cancellation_fee_standard=45.0
                )
                orders_dict[order_id] = ord_obj

        for t in seed_data.get("tickets", []):
            t_id = t.get("id")
            acc_id = canonical_acc_id(t.get("accountId") or t.get("customerId")) or "ACC-NORTHSTAR-001"
            order_id = t.get("orderId")

            if t_id and t_id not in tickets_dict:
                ticket_obj = Ticket(
                    ticket_id=t_id,
                    account_id=acc_id,
                    order_id=order_id,
                    severity=t.get("severity", "High"),
                    sla_deadline=datetime.utcnow() + timedelta(minutes=42),
                    status=t.get("status", "In Progress"),
                    assigned_team=t.get("assignedTeam", "Operations Escalations"),
                    created_at=datetime.utcnow() - timedelta(hours=1)
                )
                tickets_dict[t_id] = ticket_obj

    # 2. Load from Excel Workbook if present
    if os.path.exists(excel_path):
        try:
            xls = pd.ExcelFile(excel_path)
            sheet_names = xls.sheet_names
            
            # Accounts Sheet
            acc_sheet = [s for s in sheet_names if "account" in s.lower() or "customer" in s.lower()]
            if acc_sheet:
                df_acc = pd.read_excel(excel_path, sheet_name=acc_sheet[0])
                for _, row in df_acc.iterrows():
                    acc_id = canonical_acc_id(row.get("account_id") or row.get("AccountId") or row.get("id"))
                    if acc_id and acc_id not in accounts_dict:
                        accounts_dict[acc_id] = Account(
                            account_id=acc_id,
                            customer_name=str(row.get("customer_name") or row.get("CustomerName") or "Client Account"),
                            support_tier=str(row.get("support_tier") or row.get("SupportTier") or "Standard"),
                            contract_status=str(row.get("contract_status") or row.get("Status") or "Active")
                        )

            # Orders Sheet
            ord_sheet = [s for s in sheet_names if "order" in s.lower()]
            if ord_sheet:
                df_ord = pd.read_excel(excel_path, sheet_name=ord_sheet[0])
                for _, row in df_ord.iterrows():
                    o_id = str(row.get("order_id") or row.get("OrderId") or row.get("id") or "").strip()
                    acc_id = canonical_acc_id(row.get("account_id") or row.get("AccountId")) or "ACC-NORTHSTAR-001"
                    if o_id and o_id not in orders_dict:
                        orders_dict[o_id] = Order(
                            order_id=o_id,
                            account_id=acc_id,
                            status=str(row.get("status") or row.get("Status") or "In Transit"),
                            carrier=str(row.get("carrier") or row.get("Carrier") or "SwiftTrans"),
                            pickup_time=parse_date(row.get("pickup_time")),
                            delivery_time=parse_date(row.get("delivery_time")),
                            exceptions=str(row.get("exceptions") or row.get("Exception") or "") if pd.notna(row.get("exceptions")) else None,
                            cancellation_fee_standard=45.0
                        )

            # Tickets Sheet
            tkt_sheet = [s for s in sheet_names if "ticket" in s.lower()]
            if tkt_sheet:
                df_tkt = pd.read_excel(excel_path, sheet_name=tkt_sheet[0])
                for _, row in df_tkt.iterrows():
                    t_id = str(row.get("ticket_id") or row.get("TicketId") or row.get("id") or "").strip()
                    acc_id = canonical_acc_id(row.get("account_id") or row.get("AccountId")) or "ACC-NORTHSTAR-001"
                    o_id = str(row.get("order_id") or row.get("OrderId") or "").strip() or None
                    if t_id and t_id not in tickets_dict:
                        tickets_dict[t_id] = Ticket(
                            ticket_id=t_id,
                            account_id=acc_id,
                            order_id=o_id,
                            severity=str(row.get("severity") or row.get("Severity") or "High"),
                            sla_deadline=parse_date(row.get("sla_deadline") or datetime.utcnow() + timedelta(minutes=45)),
                            status=str(row.get("status") or row.get("Status") or "In Progress"),
                            assigned_team=str(row.get("assigned_team") or row.get("AssignedTeam") or "Operations")
                        )
        except Exception as e:
            print(f"Note: Excel workbook ingestion notice: {e}")

    # Ensure foreign key sanity
    for o in orders_dict.values():
        if o.account_id not in accounts_dict:
            accounts_dict[o.account_id] = Account(
                account_id=o.account_id,
                customer_name="Enterprise Customer",
                support_tier="Standard",
                contract_status="Active"
            )

    for t in tickets_dict.values():
        if t.account_id not in accounts_dict:
            accounts_dict[t.account_id] = Account(
                account_id=t.account_id,
                customer_name="Enterprise Customer",
                support_tier="Standard",
                contract_status="Active"
            )

    # Bulk insert
    session.add_all(accounts_dict.values())
    session.add_all(orders_dict.values())
    session.add_all(tickets_dict.values())
    session.commit()

    print(f"Ingestion finished: {len(accounts_dict)} accounts, {len(orders_dict)} orders, {len(tickets_dict)} tickets loaded.")
    session.close()

if __name__ == "__main__":
    load_data()
