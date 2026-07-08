"""
database.py — MongoDB Atlas async connection via Motor
Falls back gracefully if MongoDB is not available locally.
"""
import os, json
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DB_NAME     = os.getenv("DB_NAME", "ethioeats")
USE_LOCAL_JSON = False  # set to True if MongoDB unavailable

client = None

async def connect_db():
    global client, USE_LOCAL_JSON
    # Skip ping for Atlas URLs (they connect on first use)
    if "localhost" not in MONGODB_URL and "127.0.0.1" not in MONGODB_URL:
        client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=5000)
        print(f"  [OK] MongoDB Atlas configured: {DB_NAME}")
        return
    # Try local MongoDB
    try:
        client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=3000)
        await client.admin.command("ping")
        print(f"  [OK] Connected to local MongoDB: {DB_NAME}")
    except Exception as e:
        print(f"  [WARN] MongoDB not available ({e.__class__.__name__}) -- using JSON file fallback")
        print(f"  [INFO] Set MONGODB_URL in .env to your Atlas connection string to use cloud DB")
        USE_LOCAL_JSON = True
        client = None

async def close_db():
    global client
    if client:
        client.close()

def get_db():
    """Return the database instance. Returns None if using JSON fallback."""
    if client:
        return client[DB_NAME]
    return None  # routes handle None with JSON fallback

