"""
routes/auth.py — Register, Login, Firebase token verify
"""
from fastapi import APIRouter, HTTPException, Depends
from passlib.context import CryptContext
from datetime import datetime, timezone
import os

from database import get_db
from models import UserRegister, UserLogin, UserUpdate, UserOut

router = APIRouter()
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_pw(pw: str) -> str:
    return pwd_ctx.hash(pw)

def verify_pw(plain: str, hashed: str) -> bool:
    # Support old SHA-256 hashes from v1 for migration
    import hashlib
    if len(hashed) == 64:  # SHA-256 hex
        return hashlib.sha256(plain.encode()).hexdigest() == hashed
    return pwd_ctx.verify(plain, hashed)


# ── REGISTER ───────────────────────────────────────────────
@router.post("/register", status_code=201, summary="Register a new customer")
async def register(data: UserRegister, db=Depends(get_db)):
    existing = await db.users.find_one({"phone": data.phone})
    if existing:
        raise HTTPException(409, "Phone number already registered.")

    user = {
        "fname":    data.fname,
        "lname":    data.lname,
        "phone":    data.phone,
        "email":    data.email or "",
        "address":  data.address or "",
        "password": hash_pw(data.password),
        "points":   0,
        "joined":   datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user)
    safe = {k: v for k, v in user.items() if k not in ("password", "_id")}
    return {"user": safe}


# ── LOGIN ──────────────────────────────────────────────────
@router.post("/login", summary="Login with phone + password")
async def login(data: UserLogin, db=Depends(get_db)):
    user = await db.users.find_one({"phone": data.phone})
    if not user or not verify_pw(data.password, user.get("password", "")):
        raise HTTPException(401, "Incorrect phone number or password.")
    safe = {k: v for k, v in user.items() if k not in ("password", "_id")}
    return {"user": safe}


# ── GET PROFILE ────────────────────────────────────────────
@router.get("/profile/{phone}", summary="Get user profile")
async def get_profile(phone: str, db=Depends(get_db)):
    user = await db.users.find_one({"phone": phone})
    if not user:
        raise HTTPException(404, "User not found.")
    safe = {k: v for k, v in user.items() if k not in ("password", "_id")}
    return safe


# ── UPDATE PROFILE ─────────────────────────────────────────
@router.put("/profile/{phone}", summary="Update user profile")
async def update_profile(phone: str, data: UserUpdate, db=Depends(get_db)):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update.")
    result = await db.users.update_one({"phone": phone}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(404, "User not found.")
    return {"status": "updated"}


# ── ALL USERS (admin) ──────────────────────────────────────
@router.get("/", summary="Get all users (admin only)")
async def get_all_users(db=Depends(get_db)):
    users = await db.users.find({}, {"password": 0, "_id": 0}).to_list(1000)
    return users
