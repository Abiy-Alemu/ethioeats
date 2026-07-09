"""
EthioEats Express v2 — FastAPI Backend
======================================
Stack: FastAPI + MongoDB Atlas + Firebase Auth + Pydantic v2
Run:   python -m uvicorn main:app --reload --port 8000
Docs:  http://localhost:8000/docs
"""

from fastapi import FastAPI, HTTPException, Depends, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
import os
from dotenv import load_dotenv

from database import connect_db, close_db, get_db
from routes import orders, auth, otp, payments, users

load_dotenv()

# ── APP LIFECYCLE ──────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    print("  [OK] MongoDB connected")
    yield
    await close_db()
    print("  MongoDB disconnected")

# ── CREATE APP ─────────────────────────────────────────────
app = FastAPI(
    title="EthioEats Express API",
    description="Fast food ordering system — Telebirr + CBE payments, Firebase OTP",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS (allow frontend to call API) ─────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Replace with your Vercel URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── ROUTERS ────────────────────────────────────────────────
app.include_router(auth.router,     prefix="/api/auth",     tags=["Authentication"])
app.include_router(otp.router,      prefix="/api/otp",      tags=["OTP"])
app.include_router(orders.router,   prefix="/api/orders",   tags=["Orders"])
app.include_router(payments.router, prefix="/api/payment",  tags=["Payments"])
app.include_router(users.router,    prefix="/api/users",    tags=["Users"])

# ── SERVE FRONTEND ─────────────────────────────────────────
frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend")
if os.path.exists(frontend_dir):
    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(os.path.join(frontend_dir, "index.html"))

    @app.get("/admin", include_in_schema=False)
    async def serve_admin():
        return FileResponse(os.path.join(frontend_dir, "client.html"))

    @app.get("/account", include_in_schema=False)
    async def serve_account():
        return FileResponse(os.path.join(frontend_dir, "customer.html"))
    
    # Mount the rest of the frontend directory at root to serve app.js, images, etc.
    app.mount("/", StaticFiles(directory=frontend_dir), name="static")


# ── HEALTH CHECK ───────────────────────────────────────────
@app.get("/api/ping", tags=["Health"])
async def ping():
    return {
        "status": "ok",
        "app":    "EthioEats Express v2",
        "stack":  "FastAPI + MongoDB + Firebase",
        "docs":   "/docs",
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
