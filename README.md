# 🔥 EthioEats Express

> **Premium Fast Food Ordering System** — Built for Ethiopian restaurants with local payment integration.

![EthioEats Express](https://img.shields.io/badge/EthioEats-Express-ff6b2b?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3.x-blue?style=for-the-badge&logo=python)
![Status](https://img.shields.io/badge/Status-Live%20Sandbox-green?style=for-the-badge)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🛒 **Online Menu & Cart** | 18 food items across 5 categories with live search and filters |
| 📱 **Telebirr Payment** | Integrated with Ethio Telecom Telebirr payment gateway |
| 🏦 **CBE Birr Payment** | Commercial Bank of Ethiopia mobile banking integration |
| 🔐 **Real OTP Verification** | Server-side 6-digit OTP with 5-min expiry, rate limiting, attempt tracking |
| 👤 **Customer Accounts** | Sign-up, login, profile, order history, loyalty points |
| ⭐ **Loyalty Points** | Earn 1 point per 10 ETB — Bronze/Silver/Gold/Platinum tiers |
| 📍 **Google Maps** | Restaurant location on embedded OpenStreetMap |
| 📋 **Order Tracking** | Track by Order ID or Phone Number |
| 🛵 **Delivery & Takeaway** | Both modes with free delivery over 500 ETB |
| ✅ **Admin Accept/Reject** | Real-time order queue with accept/reject and custom rejection reasons |
| 📊 **Admin Dashboard** | Revenue, customer list, menu manager, order status management |
| 🔔 **Live Notifications** | Browser notifications + toast alerts for new orders (10s polling) |

---

## 🚀 Quick Start

### Requirements
- Python 3.x (no external packages needed)

### Run Locally
```bash
git clone https://github.com/Abiy-Alemu/ethioeats.git
cd ethioeats
python server.py
```

Open: **http://localhost:8080**

---

## 🌐 Pages

| URL | Description |
|---|---|
| `http://localhost:8080` | Main customer-facing website |
| `http://localhost:8080/client.html` | Restaurant admin dashboard |
| `http://localhost:8080/customer.html` | Customer account portal |

---

## 🌍 Sharing with Others (Same Network)

Find your local IP:
```powershell
ipconfig
```
Share: `http://YOUR_IP:8080` — anyone on the same Wi-Fi can access.

**For public internet sharing**, download [ngrok](https://ngrok.com) and run:
```bash
ngrok http 8080
```
Share the generated `https://xxxxx.ngrok.io` link with anyone worldwide.

---

## 💳 Production Payment Setup

### Telebirr (Ethio Telecom)
1. Register at: https://developer.ethiotelecom.et
2. Get: `TELEBIRR_APP_ID`, `TELEBIRR_APP_KEY`
3. In `server.py`: set `TELEBIRR_SANDBOX = False` and fill credentials

### CBE Birr
1. Contact CBE Corporate Banking for merchant API access
2. Get: `CBE_CLIENT_ID`, `CBE_CLIENT_SECRET`, `CBE_MERCHANT_ID`
3. In `server.py`: set `CBE_SANDBOX = False` and fill credentials

### SMS OTP (Africa's Talking)
1. Register at: https://africastalking.com
2. Get: `SMS_API_KEY`, `SMS_USERNAME`
3. In `server.py`: set `SMS_ENABLED = True` and fill credentials

---

## 📁 Project Structure

```
ethioeats/
├── index.html          # Main website
├── client.html         # Admin dashboard
├── customer.html       # Customer portal
├── style.css           # All styles
├── app.js              # Main site logic
├── client.js           # Admin dashboard logic
├── customer.js         # Customer portal logic
├── server.py           # Python backend (API + file server)
└── README.md
```

---

## 👤 Merchant Details

- **Name**: Abiy Alemu Mengist
- **Telebirr**: 0929464830
- **CBE Account**: 1000270328702
- **Location**: Bole, Addis Ababa, Ethiopia

---

## 📄 License

MIT License — Free to use and modify.

Built with ❤️ by Abiy Alemu | EthioEats Express
