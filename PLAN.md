# Implementation Plan: EthioEats Express — Full Professional Website

## Features to Build
1. Google Map embed (restaurant location — Bole, Addis Ababa)
2. Sign Up / Login modal (auth stored in backend + localStorage)
3. Client View (Restaurant Admin Dashboard — all orders, update status, revenue)
4. Customer View (Customer Portal — profile, order history, re-order)
5. Order Tracking List (all past orders per user with live status)
6. Testimonials / Reviews section
7. About / Contact section
8. Special Offers / Promotions banner
9. Loyalty Points system (per customer)
10. Backend API endpoints for users, orders, status updates

## Files
- index.html       — Main site (map, auth, offers, reviews, contact)
- style.css        — All styles including new components
- app.js           — Main site JS (auth, cart, payment, tracking)
- client.html      — Restaurant Admin Dashboard
- client.js        — Admin dashboard JS
- customer.html    — Customer Portal (profile + order history)
- customer.js      — Customer portal JS
- server.py        — Full Python backend (users, orders, auth)
