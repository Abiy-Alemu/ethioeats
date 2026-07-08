"""
routes/payments.py — Telebirr + CBE gateway (sandbox & production)
"""
from fastapi import APIRouter, HTTPException, Request, Depends
from datetime import datetime, timezone
import hashlib, random, time, os, json

from database import get_db
from models import TelebirrInitiate, CBEInitiate

router = APIRouter()

# ── CONFIG (from .env) ─────────────────────────────────────
TELEBIRR_SANDBOX    = os.getenv("TELEBIRR_SANDBOX", "true").lower() == "true"
TELEBIRR_APP_ID     = os.getenv("TELEBIRR_APP_ID",  "your_telebirr_app_id")
TELEBIRR_APP_KEY    = os.getenv("TELEBIRR_APP_KEY",  "your_telebirr_app_key")
TELEBIRR_NOTIFY_URL = os.getenv("TELEBIRR_NOTIFY_URL", "http://localhost:8000/api/payment/telebirr/callback")
TELEBIRR_RETURN_URL = os.getenv("TELEBIRR_RETURN_URL", "http://localhost:8000/payment-success")

CBE_SANDBOX        = os.getenv("CBE_SANDBOX", "true").lower() == "true"
CBE_CLIENT_ID      = os.getenv("CBE_CLIENT_ID",  "your_cbe_client_id")
CBE_CLIENT_SECRET  = os.getenv("CBE_CLIENT_SECRET", "your_cbe_client_secret")
CBE_MERCHANT_ID    = os.getenv("CBE_MERCHANT_ID",    "your_cbe_merchant_id")
CBE_NOTIFY_URL     = os.getenv("CBE_NOTIFY_URL", "http://localhost:8000/api/payment/cbe/callback")

PORT = os.getenv("PORT", "8000")


# ── GATEWAY STATUS ─────────────────────────────────────────
@router.get("/status", summary="Payment gateway configuration status")
async def gateway_status():
    return {
        "telebirr": {
            "mode":       "sandbox" if TELEBIRR_SANDBOX else "production",
            "configured": TELEBIRR_APP_ID != "your_telebirr_app_id",
        },
        "cbe": {
            "mode":       "sandbox" if CBE_SANDBOX else "production",
            "configured": CBE_CLIENT_ID != "your_cbe_client_id",
        },
    }


# ── TELEBIRR INITIATE ──────────────────────────────────────
@router.post("/telebirr/initiate", summary="Initiate Telebirr H5 payment")
async def telebirr_initiate(data: TelebirrInitiate, db=Depends(get_db)):
    if TELEBIRR_SANDBOX:
        return {
            "success":  True,
            "mode":     "sandbox",
            "orderId":  data.orderId,
            "amount":   data.amount,
            "message":  f"Sandbox payment initiated for {data.amount:.2f} ETB",
            "toPayUrl": f"http://localhost:{PORT}/telebirr-sandbox?orderId={data.orderId}&amount={data.amount}",
        }

    # ── PRODUCTION: Telebirr H5 API ───────────────────────
    import urllib.request
    timestamp = str(int(time.time() * 1000))
    nonce     = str(random.randint(100000, 999999))
    sign_str  = (
        f"appId={TELEBIRR_APP_ID}"
        f"&merch_code={TELEBIRR_APP_ID}"
        f"&nonce={nonce}"
        f"&notifyUrl={TELEBIRR_NOTIFY_URL}"
        f"&outTradeNo={data.orderId}"
        f"&returnUrl={TELEBIRR_RETURN_URL}"
        f"&subject=EthioEats Order {data.orderId}"
        f"&timeoutExpress=30m"
        f"&timestamp={timestamp}"
        f"&totalAmount={data.amount:.2f}"
        f"{TELEBIRR_APP_KEY}"
    )
    signature = hashlib.sha256(sign_str.encode()).hexdigest().upper()

    payload = json.dumps({
        "appId":        TELEBIRR_APP_ID,
        "timestamp":    timestamp,
        "nonce":        nonce,
        "outTradeNo":   data.orderId,
        "subject":      f"EthioEats Order {data.orderId}",
        "totalAmount":  f"{data.amount:.2f}",
        "timeoutExpress": "30m",
        "notifyUrl":    TELEBIRR_NOTIFY_URL,
        "returnUrl":    TELEBIRR_RETURN_URL,
        "sign":         signature,
    }).encode("utf-8")

    try:
        req = urllib.request.Request(
            "https://app.ethiomobilemoney.et:2121/ammapi/payment/service/generateAitToken",
            data=payload,
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode())
        return {"success": True, "mode": "production", **result}
    except Exception as e:
        raise HTTPException(502, f"Telebirr gateway error: {e}")


# ── TELEBIRR CALLBACK (webhook from Ethio Telecom) ─────────
@router.post("/telebirr/callback", summary="Telebirr payment webhook callback")
async def telebirr_callback(request: Request, db=Depends(get_db)):
    try:
        data = await request.json()
    except Exception:
        data = {}
    print(f"  [TELEBIRR CALLBACK] {json.dumps(data, indent=2)}")

    order_id = data.get("outTradeNo") or data.get("orderId")
    status   = data.get("tradeStatus", "")
    if order_id and status in ("SUCCESS", "TRADE_SUCCESS"):
        await db.orders.update_one(
            {"orderId": order_id},
            {"$set": {
                "status":     "confirmed",
                "paymentRef": data.get("transactionNo", ""),
                "paidAt":     datetime.now(timezone.utc).isoformat(),
            }},
        )
    return {"code": "200", "message": "success"}


# ── CBE INITIATE ───────────────────────────────────────────
@router.post("/cbe/initiate", summary="Initiate CBE Birr payment")
async def cbe_initiate(data: CBEInitiate, db=Depends(get_db)):
    if CBE_SANDBOX:
        return {
            "success":     True,
            "mode":        "sandbox",
            "referenceId": f"CBE-SBX-{data.orderId}",
            "status":      "PENDING",
            "message":     f"Sandbox CBE transfer of {data.amount:.2f} ETB initiated.",
        }

    # ── PRODUCTION: CBE OAuth2 + payment ──────────────────
    import urllib.request, urllib.parse
    try:
        # 1. Get access token
        token_data = urllib.parse.urlencode({
            "grant_type":    "client_credentials",
            "client_id":     CBE_CLIENT_ID,
            "client_secret": CBE_CLIENT_SECRET,
        }).encode()
        token_req = urllib.request.Request(
            "https://api.cbebirr.com/api/v1/oauth/token",
            data=token_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        with urllib.request.urlopen(token_req, timeout=10) as r:
            access_token = json.loads(r.read().decode())["access_token"]

        # 2. Initiate payment
        pay_payload = json.dumps({
            "merchantId":      CBE_MERCHANT_ID,
            "orderId":         data.orderId,
            "amount":          f"{data.amount:.2f}",
            "currency":        "ETB",
            "customerAccount": data.account,
            "description":     f"EthioEats Order {data.orderId}",
            "callbackUrl":     CBE_NOTIFY_URL,
        }).encode()
        pay_req = urllib.request.Request(
            "https://api.cbebirr.com/api/v1/payments/initiate",
            data=pay_payload,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type":  "application/json",
            },
        )
        with urllib.request.urlopen(pay_req, timeout=15) as r:
            result = json.loads(r.read().decode())
        return {"success": True, "mode": "production", **result}
    except Exception as e:
        raise HTTPException(502, f"CBE gateway error: {e}")


# ── CBE CALLBACK (webhook from CBE) ───────────────────────
@router.post("/cbe/callback", summary="CBE Birr payment webhook callback")
async def cbe_callback(request: Request, db=Depends(get_db)):
    try:
        data = await request.json()
    except Exception:
        data = {}
    print(f"  [CBE CALLBACK] {json.dumps(data, indent=2)}")

    order_id = data.get("orderId")
    if order_id and data.get("status") == "SUCCESS":
        await db.orders.update_one(
            {"orderId": order_id},
            {"$set": {
                "status":     "confirmed",
                "paymentRef": data.get("referenceId", ""),
                "paidAt":     datetime.now(timezone.utc).isoformat(),
            }},
        )
    return {"status": "received"}
