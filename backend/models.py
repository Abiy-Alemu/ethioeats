"""
models.py — Pydantic v2 data models for validation
"""
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


class OrderStatus(str, Enum):
    pending   = "pending"
    confirmed = "confirmed"
    preparing = "preparing"
    ready     = "ready"
    delivered = "delivered"
    cancelled = "cancelled"


class OrderType(str, Enum):
    delivery = "delivery"
    takeaway = "takeaway"


class PaymentProvider(str, Enum):
    telebirr = "Telebirr"
    cbe      = "CBE Birr"


# ── USER MODELS ────────────────────────────────────────────
class UserRegister(BaseModel):
    fname:    str = Field(..., min_length=1, max_length=50)
    lname:    str = Field("", max_length=50)
    phone:    str = Field(..., min_length=9, max_length=15)
    email:    Optional[str] = None
    address:  Optional[str] = None
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    phone:    str
    password: str


class UserUpdate(BaseModel):
    fname:   Optional[str] = None
    lname:   Optional[str] = None
    email:   Optional[str] = None
    address: Optional[str] = None


class UserOut(BaseModel):
    fname:   str
    lname:   str
    phone:   str
    email:   Optional[str] = None
    address: Optional[str] = None
    points:  int = 0
    joined:  Optional[str] = None


# ── ORDER MODELS ───────────────────────────────────────────
class OrderItem(BaseModel):
    id:    str
    name:  str
    qty:   int
    price: float


class OrderCreate(BaseModel):
    orderId:    str
    txRef:      Optional[str] = None
    custName:   str
    phone:      Optional[str] = ""
    provider:   PaymentProvider
    senderAcc:  Optional[str] = None
    merchantAcc:Optional[str] = None
    items:      List[str]
    statuses:   Optional[List[str]] = []
    total:      float
    orderType:  OrderType
    address:    Optional[str] = "Takeaway"
    status:     OrderStatus = OrderStatus.confirmed
    date:       Optional[str] = None


class OrderStatusUpdate(BaseModel):
    orderId: str
    status:  OrderStatus
    reason:  Optional[str] = None   # for rejections


# ── OTP MODELS ─────────────────────────────────────────────
class OTPRequest(BaseModel):
    phone: str = Field(..., min_length=9)


class OTPVerify(BaseModel):
    phone: str
    code:  str


# ── PAYMENT MODELS ─────────────────────────────────────────
class TelebirrInitiate(BaseModel):
    orderId: str
    amount:  float
    phone:   str


class CBEInitiate(BaseModel):
    orderId: str
    amount:  float
    account: str


class TelebirrCallback(BaseModel):
    outTradeNo:    Optional[str] = None
    transactionNo: Optional[str] = None
    tradeStatus:   Optional[str] = None


class CBECallback(BaseModel):
    orderId:     Optional[str] = None
    referenceId: Optional[str] = None
    status:      Optional[str] = None


# ── CONTACT MODEL ──────────────────────────────────────────
class ContactMessage(BaseModel):
    name:    str
    phone:   str
    subject: str
    message: str
