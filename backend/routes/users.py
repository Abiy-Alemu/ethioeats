"""
routes/users.py — User management (admin view, loyalty)
"""
from fastapi import APIRouter, HTTPException, Depends
from database import get_db

router = APIRouter()


@router.get("/", summary="All users (admin)")
async def list_users(db=Depends(get_db)):
    users = await db.users.find({}, {"password": 0, "_id": 0}).to_list(500)
    return users


@router.get("/{phone}/loyalty", summary="Get customer loyalty info")
async def get_loyalty(phone: str, db=Depends(get_db)):
    user = await db.users.find_one({"phone": phone}, {"password": 0, "_id": 0})
    if not user:
        raise HTTPException(404, "User not found.")
    pts = user.get("points", 0)
    tier = "Platinum" if pts >= 2000 else "Gold" if pts >= 1000 else "Silver" if pts >= 300 else "Bronze"
    next_tier = {"Bronze": 300, "Silver": 1000, "Gold": 2000, "Platinum": 999999}
    return {
        "phone":     phone,
        "points":    pts,
        "tier":      tier,
        "nextTier":  next_tier[tier] - pts,
    }


@router.delete("/{phone}", summary="Delete user account")
async def delete_user(phone: str, db=Depends(get_db)):
    result = await db.users.delete_one({"phone": phone})
    if result.deleted_count == 0:
        raise HTTPException(404, "User not found.")
    return {"status": "deleted"}
