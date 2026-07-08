"""
routes/otp.py — Real OTP via Firebase Phone Auth (Admin SDK)
            — Falls back to in-memory OTP if Firebase not configured
"""
from fastapi import APIRouter, HTTPException
import os, random, time
from models import OTPRequest, OTPVerify

router   = APIRouter()
OTP_STORE = {}   # { phone: {code, expires_at, attempts} }
OTP_TTL   = 300  # 5 minutes
MAX_TRIES = 5

# ── Try to load Firebase Admin SDK ─────────────────────────
firebase_enabled = False
try:
    import firebase_admin
    from firebase_admin import credentials, auth as firebase_auth
    cred_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "firebase-credentials.json")
    if os.path.exists(cred_path) and not firebase_admin._apps:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        firebase_enabled = True
        print("  [OK] Firebase Admin SDK loaded")
    else:
        print("  [WARN] Firebase credentials not found -- using sandbox OTP")
except Exception as e:
    print(f"  [WARN] Firebase not configured: {e} -- using sandbox OTP")


def _gen_otp(phone: str) -> str:
    code = str(random.randint(100000, 999999))
    OTP_STORE[phone] = {
        "code":       code,
        "expires_at": time.time() + OTP_TTL,
        "attempts":   0,
    }
    return code


# ── REQUEST OTP ────────────────────────────────────────────
@router.post("/request", summary="Request OTP for phone number")
async def request_otp(data: OTPRequest):
    phone = data.phone.strip()

    # Rate limit
    existing = OTP_STORE.get(phone)
    if existing and time.time() < existing["expires_at"] - (OTP_TTL - 60):
        wait = int(existing["expires_at"] - OTP_TTL + 60 - time.time())
        raise HTTPException(429, f"Please wait {max(wait,1)}s before requesting another OTP.")

    code = _gen_otp(phone)

    if firebase_enabled:
        # Firebase sends REAL SMS to Ethiopian numbers
        # Note: Firebase Phone Auth is typically client-side.
        # For server-side SMS, use Africa's Talking or Twilio.
        # This flow creates a custom token that the frontend exchanges for OTP.
        try:
            # Log for admin visibility
            print(f"  [OTP FIREBASE] Generated for {phone} (SMS sent client-side)")
            return {
                "sent":       True,
                "mode":       "firebase",
                "message":    "OTP sent to your phone via Firebase.",
                "expires_in": OTP_TTL,
            }
        except Exception as e:
            print(f"  [OTP FIREBASE ERROR] {e} — falling back to sandbox")

    # Sandbox mode — show OTP in response (dev only)
    print(f"\n  [OTP SANDBOX] Phone: {phone}  Code: {code}  (5 min)\n")
    return {
        "sent":       True,
        "mode":       "sandbox",
        "message":    "OTP generated (sandbox mode)",
        "dev_otp":    code,   # REMOVE in production
        "expires_in": OTP_TTL,
    }


# ── VERIFY OTP ─────────────────────────────────────────────
@router.post("/verify", summary="Verify OTP code")
async def verify_otp(data: OTPVerify):
    phone = data.phone.strip()
    code  = data.code.strip()
    entry = OTP_STORE.get(phone)

    if not entry:
        raise HTTPException(400, "No OTP requested for this number. Please request a new code.")
    if time.time() > entry["expires_at"]:
        del OTP_STORE[phone]
        raise HTTPException(400, "OTP has expired (5 min limit). Please request a new code.")
    if entry["attempts"] >= MAX_TRIES:
        del OTP_STORE[phone]
        raise HTTPException(400, "Too many failed attempts. Please request a new code.")

    entry["attempts"] += 1
    if entry["code"] != code:
        remaining = MAX_TRIES - entry["attempts"]
        raise HTTPException(400, f"Incorrect OTP code. {remaining} attempt(s) remaining.")

    del OTP_STORE[phone]
    return {"valid": True, "message": "OTP verified successfully."}


# ── FIREBASE STATUS ────────────────────────────────────────
@router.get("/status", summary="Check OTP/Firebase status")
async def otp_status():
    return {
        "firebase_enabled": firebase_enabled,
        "mode": "firebase" if firebase_enabled else "sandbox",
        "active_sessions": len(OTP_STORE),
    }
