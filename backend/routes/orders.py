"""
routes/orders.py — Full CRUD for orders
Uses MongoDB Atlas when available, falls back to orders.json locally
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from datetime import datetime, timezone
from typing import Optional, List
import json, os

from database import get_db
from models import OrderCreate, OrderStatusUpdate

router = APIRouter()

# ── JSON FALLBACK (when MongoDB not available) ─────────────
JSON_PATH = os.path.join(os.path.dirname(__file__), "..", "orders.json")

def _load_json():
    if not os.path.exists(JSON_PATH):
        return []
    with open(JSON_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def _save_json(orders):
    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(orders, f, indent=2, ensure_ascii=False)

def _clean(order: dict) -> dict:
    order.pop("_id", None)
    return order


# ── GET ALL ORDERS ─────────────────────────────────────────
@router.get("/", summary="Get all orders (admin)")
async def get_all_orders(
    status: Optional[str] = Query(None),
    limit:  int = Query(200, le=500),
    db=Depends(get_db),
):
    if db is None:
        orders = _load_json()
        if status:
            orders = [o for o in orders if o.get("status") == status]
        return orders[:limit]
    query = {"status": status} if status else {}
    orders = await db.orders.find(query).sort("_id", -1).limit(limit).to_list(limit)
    return [_clean(o) for o in orders]


# ── GET PENDING ORDERS ─────────────────────────────────────
@router.get("/pending", summary="Orders needing accept/reject")
async def get_pending_orders(db=Depends(get_db)):
    if db is None:
        orders = _load_json()
        return [o for o in orders if o.get("status") in ("confirmed", "pending")]
    orders = await db.orders.find(
        {"status": {"$in": ["confirmed", "pending"]}}
    ).sort("_id", -1).to_list(100)
    return [_clean(o) for o in orders]


# ── GET MY ORDERS (by phone) ───────────────────────────────
@router.get("/my/{phone}", summary="Get orders by customer phone")
async def get_my_orders(phone: str, db=Depends(get_db)):
    clean = phone.replace(" ", "").replace("-", "")
    if db is None:
        orders = _load_json()
        return [o for o in orders if (o.get("phone","")).replace(" ","").replace("-","") == clean]
    orders = await db.orders.find({"phone": clean}).sort("_id", -1).to_list(100)
    return [_clean(o) for o in orders]


# ── TRACK BY ORDER ID ──────────────────────────────────────
@router.get("/track/{order_id}", summary="Track a single order by ID")
async def track_order(order_id: str, db=Depends(get_db)):
    uid = order_id.upper()
    if db is None:
        orders = _load_json()
        order = next((o for o in orders if o.get("orderId","").upper() == uid
                      or o.get("txRef","").upper() == uid), None)
        if not order:
            raise HTTPException(404, f"No order found with ID: {order_id}")
        return order
    order = await db.orders.find_one({"$or": [{"orderId": uid}, {"txRef": uid}]})
    if not order:
        raise HTTPException(404, f"No order found with ID: {order_id}")
    return _clean(order)


# ── PLACE ORDER ────────────────────────────────────────────
@router.post("/", status_code=201, summary="Place a new order")
async def place_order(data: OrderCreate, db=Depends(get_db)):
    order = data.model_dump()
    order["date"] = order.get("date") or datetime.now(timezone.utc).strftime(
        "%d/%m/%Y, %I:%M:%S %p"
    )
    if db is None:
        orders = _load_json()
        if any(o["orderId"] == data.orderId for o in orders):
            return {"status": "already_exists", "orderId": data.orderId}
        orders.insert(0, order)
        _save_json(orders)
        print(f"  [ORDER/JSON] {data.orderId} | {data.custName} | {data.total} ETB")
        return {"status": "saved", "orderId": data.orderId, "pointsEarned": int(data.total/10)}

    existing = await db.orders.find_one({"orderId": data.orderId})
    if existing:
        return {"status": "already_exists", "orderId": data.orderId}
    await db.orders.insert_one(order)
    pts = int(data.total / 10)
    if data.phone and pts > 0:
        await db.users.update_one({"phone": data.phone}, {"$inc": {"points": pts}})
    print(f"  [ORDER] {data.orderId} | {data.custName} | {data.total} ETB | {data.provider}")
    return {"status": "saved", "orderId": data.orderId, "pointsEarned": pts}


# ── UPDATE STATUS ──────────────────────────────────────────
@router.put("/status", summary="Update order status (admin)")
async def update_status(data: OrderStatusUpdate, db=Depends(get_db)):
    if db is None:
        orders = _load_json()
        found = False
        for o in orders:
            if o["orderId"] == data.orderId:
                o["status"] = data.status
                if data.reason: o["rejectionReason"] = data.reason
                found = True; break
        if not found: raise HTTPException(404, "Order not found.")
        _save_json(orders)
        return {"status": "updated"}
    update = {"$set": {"status": data.status}}
    if data.reason: update["$set"]["rejectionReason"] = data.reason
    result = await db.orders.update_one({"orderId": data.orderId}, update)
    if result.matched_count == 0: raise HTTPException(404, "Order not found.")
    return {"status": "updated"}


# ── ACCEPT ORDER ───────────────────────────────────────────
@router.post("/accept/{order_id}", summary="Accept an order")
async def accept_order(order_id: str, db=Depends(get_db)):
    if db is None:
        orders = _load_json()
        for o in orders:
            if o["orderId"] == order_id:
                o["status"] = "preparing"; _save_json(orders)
                print(f"  [ACCEPT] {order_id}")
                return {"status": "accepted", "orderId": order_id}
        raise HTTPException(404, "Order not found.")
    result = await db.orders.update_one(
        {"orderId": order_id},
        {"$set": {"status": "preparing", "acceptedAt": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0: raise HTTPException(404, "Order not found.")
    print(f"  [ACCEPT] {order_id}")
    return {"status": "accepted", "orderId": order_id}


# ── REJECT ORDER ───────────────────────────────────────────
@router.post("/reject/{order_id}", summary="Reject an order")
async def reject_order(order_id: str, reason: str = "Restaurant unavailable.", db=Depends(get_db)):
    if db is None:
        orders = _load_json()
        for o in orders:
            if o["orderId"] == order_id:
                o["status"] = "cancelled"
                o["rejectionReason"] = reason
                _save_json(orders)
                print(f"  [REJECT] {order_id} -- {reason}")
                return {"status": "rejected", "orderId": order_id}
        raise HTTPException(404, "Order not found.")
    result = await db.orders.update_one(
        {"orderId": order_id},
        {"$set": {"status": "cancelled", "rejectionReason": reason,
                  "rejectedAt": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0: raise HTTPException(404, "Order not found.")
    print(f"  [REJECT] {order_id} -- {reason}")
    return {"status": "rejected", "orderId": order_id, "reason": reason}


# ── STATS ──────────────────────────────────────────────────
@router.get("/stats/summary", summary="Revenue statistics")
async def get_stats(db=Depends(get_db)):
    if db is None:
        orders = _load_json()
        total   = len(orders)
        revenue = sum(o.get("total",0) for o in orders)
        avg     = revenue/total if total else 0
        pending = sum(1 for o in orders if o.get("status") in ("confirmed","pending"))
        t_rev   = sum(o.get("total",0) for o in orders if o.get("provider")=="Telebirr")
        c_rev   = sum(o.get("total",0) for o in orders if o.get("provider")=="CBE Birr")
        return {"total":total,"revenue":revenue,"avg":avg,"pending":pending,"telebirrRev":t_rev,"cbeRev":c_rev}
    pipeline = [{"$group":{"_id":None,"total":{"$sum":1},"revenue":{"$sum":"$total"},"avg":{"$avg":"$total"}}}]
    result  = await db.orders.aggregate(pipeline).to_list(1)
    summary = result[0] if result else {"total":0,"revenue":0,"avg":0}
    summary.pop("_id", None)
    pending = await db.orders.count_documents({"status":{"$in":["confirmed","pending"]}})
    t = await db.orders.aggregate([{"$match":{"provider":"Telebirr"}},{"$group":{"_id":None,"t":{"$sum":"$total"}}}]).to_list(1)
    c = await db.orders.aggregate([{"$match":{"provider":"CBE Birr"}},{"$group":{"_id":None,"t":{"$sum":"$total"}}}]).to_list(1)
    return {**summary,"pending":pending,"telebirrRev":t[0]["t"] if t else 0,"cbeRev":c[0]["t"] if c else 0}
