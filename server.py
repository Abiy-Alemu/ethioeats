"""
EthioEats Express — Full-Stack Server with Real OTP + Payment Gateway Stubs
============================================================================
PRODUCTION CHECKLIST:
  Telebirr:
    - Register at: https://developer.ethiotelecom.et
    - Get: TELEBIRR_APP_ID, TELEBIRR_APP_KEY, TELEBIRR_PUBLIC_KEY
    - Set TELEBIRR_SANDBOX = False when going live

  CBE Birr:
    - Contact CBE corporate banking for merchant API access
    - Get: CBE_CLIENT_ID, CBE_CLIENT_SECRET, CBE_MERCHANT_ID

  SMS OTP:
    - Register at: https://africastalking.com  OR  Ethio Telecom SMS API
    - Get: SMS_API_KEY, SMS_SENDER_ID
    - Set SMS_ENABLED = True and fill credentials
"""

import http.server
import json
import os
import hashlib
import sys
import random
import time
import hmac
import base64
import urllib.request
import urllib.parse
import urllib.error
from datetime import datetime, timezone

# ── PORT ──────────────────────────────────────────────────────────────────────
PORT = 8080

# ── DATABASE FILES ────────────────────────────────────────────────────────────
ORDERS_DB = 'orders.json'
USERS_DB  = 'users.json'

# ── OTP STORE (in-memory, expires after 5 minutes) ───────────────────────────
OTP_STORE = {}   # { phone: { code, expires_at, attempts } }
OTP_TTL   = 300  # 5 minutes in seconds
OTP_MAX_ATTEMPTS = 5

# ══════════════════════════════════════════════════════════════════════════════
# PAYMENT GATEWAY CONFIGURATION
# Set SANDBOX = True to use test mode. False = LIVE (needs real credentials)
# ══════════════════════════════════════════════════════════════════════════════
TELEBIRR_SANDBOX    = True   # <-- change to False for production
TELEBIRR_APP_ID     = "your_telebirr_app_id_here"       # from Ethio Telecom Developer Portal
TELEBIRR_APP_KEY    = "your_telebirr_app_key_here"       # from Ethio Telecom Developer Portal
TELEBIRR_PUBLIC_KEY = "your_telebirr_rsa_public_key"    # Ethio Telecom's RSA public key
TELEBIRR_NOTIFY_URL = f"http://localhost:{PORT}/api/telebirr/callback"
TELEBIRR_RETURN_URL = f"http://localhost:{PORT}/payment-success.html"

# Telebirr API endpoints
TELEBIRR_SANDBOX_URL    = "https://app.ethiomobilemoney.et:2121/ammapi/payment/service/generateAitToken"
TELEBIRR_PRODUCTION_URL = "https://app.ethiomobilemoney.et:443/ammapi/payment/service/generateAitToken"
TELEBIRR_BASE_URL = TELEBIRR_SANDBOX_URL if TELEBIRR_SANDBOX else TELEBIRR_PRODUCTION_URL

CBE_SANDBOX        = True    # <-- change to False for production
CBE_CLIENT_ID      = "your_cbe_client_id_here"          # from CBE Merchant Portal
CBE_CLIENT_SECRET  = "your_cbe_client_secret_here"      # from CBE Merchant Portal
CBE_MERCHANT_ID    = "your_cbe_merchant_id_here"         # from CBE
CBE_NOTIFY_URL     = f"http://localhost:{PORT}/api/cbe/callback"
CBE_SANDBOX_URL    = "https://sandbox.cbebirr.com/api/v1"
CBE_PROD_URL       = "https://api.cbebirr.com/api/v1"
CBE_BASE_URL       = CBE_SANDBOX_URL if CBE_SANDBOX else CBE_PROD_URL

SMS_ENABLED        = False   # <-- set True when you have SMS credentials
SMS_API_KEY        = "your_africastalking_api_key"       # Africa's Talking
SMS_USERNAME       = "your_africastalking_username"
SMS_SENDER_ID      = "EthioEats"                         # your registered sender ID

# ══════════════════════════════════════════════════════════════════════════════
# DATABASE HELPERS
# ══════════════════════════════════════════════════════════════════════════════
def load_json(path):
    if not os.path.exists(path):
        return []
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return []

def save_json(path, data):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def hash_pass(pw):
    return hashlib.sha256(pw.encode()).hexdigest()

def now_iso():
    return datetime.now(timezone.utc).isoformat()

# ══════════════════════════════════════════════════════════════════════════════
# OTP ENGINE
# ══════════════════════════════════════════════════════════════════════════════
def generate_otp(phone: str) -> str:
    """Generate a 6-digit OTP, store it server-side, return it."""
    code = str(random.randint(100000, 999999))
    OTP_STORE[phone] = {
        'code':        code,
        'expires_at':  time.time() + OTP_TTL,
        'attempts':    0,
        'verified':    False,
    }
    return code

def verify_otp(phone: str, code: str) -> dict:
    """Verify OTP. Returns {valid: bool, reason: str}"""
    entry = OTP_STORE.get(phone)
    if not entry:
        return {'valid': False, 'reason': 'No OTP requested for this number. Please request a new code.'}
    if time.time() > entry['expires_at']:
        del OTP_STORE[phone]
        return {'valid': False, 'reason': 'OTP has expired (5 min limit). Please request a new code.'}
    if entry['attempts'] >= OTP_MAX_ATTEMPTS:
        del OTP_STORE[phone]
        return {'valid': False, 'reason': 'Too many failed attempts. Please request a new code.'}
    entry['attempts'] += 1
    if entry['code'] != code.strip():
        remaining = OTP_MAX_ATTEMPTS - entry['attempts']
        return {'valid': False, 'reason': f'Incorrect OTP code. {remaining} attempt(s) remaining.'}
    entry['verified'] = True
    return {'valid': True, 'reason': 'OTP verified successfully.'}

def send_otp_sms(phone: str, code: str) -> dict:
    """
    Send OTP via SMS.
    - If SMS_ENABLED=True: sends via Africa's Talking API
    - If SMS_ENABLED=False: prints to console (sandbox demo mode)
    """
    message = f"EthioEats Express: Your verification code is {code}. Valid for 5 minutes. Do not share this code."

    if not SMS_ENABLED:
        # SANDBOX MODE: Print to console so you can see the OTP
        print(f"\n  [OTP SANDBOX] Phone: {phone}  |  Code: {code}  |  Expires in 5 min\n")
        return {'sent': True, 'mode': 'sandbox', 'message': 'OTP logged to server console (SMS not configured).'}

    # PRODUCTION: Africa's Talking SMS API
    try:
        import urllib.parse
        data = urllib.parse.urlencode({
            'username': SMS_USERNAME,
            'to':       phone if phone.startswith('+') else '+251' + phone.lstrip('0'),
            'message':  message,
            'from':     SMS_SENDER_ID,
        }).encode('utf-8')
        req = urllib.request.Request(
            'https://api.africastalking.com/version1/messaging',
            data=data,
            headers={
                'apiKey':       SMS_API_KEY,
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept':       'application/json',
            }
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            result = json.loads(resp.read().decode())
            print(f"  [OTP SMS SENT] {phone} -> {result}")
            return {'sent': True, 'mode': 'production', 'result': result}
    except Exception as e:
        print(f"  [OTP SMS ERROR] {e}")
        return {'sent': False, 'error': str(e)}

# ══════════════════════════════════════════════════════════════════════════════
# TELEBIRR PAYMENT GATEWAY
# ══════════════════════════════════════════════════════════════════════════════
def create_telebirr_payment(order_id: str, amount: float, customer_phone: str) -> dict:
    """
    Build a Telebirr H5 payment request.
    Real API: POST to TELEBIRR_BASE_URL with signed parameters.
    """
    if TELEBIRR_SANDBOX:
        # SANDBOX: return mock payment URL
        token = base64.b64encode(f"SANDBOX:{order_id}:{amount}".encode()).decode()
        return {
            'success': True,
            'mode':    'sandbox',
            'toPayUrl': f"http://localhost:{PORT}/telebirr-sandbox.html?token={token}&amount={amount}&orderId={order_id}",
            'rawRequest': 'Sandbox mode — no real API call made.',
        }

    # PRODUCTION Telebirr H5 API
    timestamp = str(int(time.time() * 1000))
    nonce     = str(random.randint(100000, 999999))

    # Build the sign string (Telebirr requires specific field ordering)
    sign_str = (
        f"appId={TELEBIRR_APP_ID}"
        f"&merch_code={TELEBIRR_APP_ID}"
        f"&nonce={nonce}"
        f"&notifyUrl={TELEBIRR_NOTIFY_URL}"
        f"&outTradeNo={order_id}"
        f"&returnUrl={TELEBIRR_RETURN_URL}"
        f"&subject=EthioEats Order {order_id}"
        f"&timeoutExpress=30m"
        f"&timestamp={timestamp}"
        f"&totalAmount={amount:.2f}"
        f"{TELEBIRR_APP_KEY}"
    )
    signature = hashlib.sha256(sign_str.encode()).hexdigest().upper()

    payload = json.dumps({
        "appId":        TELEBIRR_APP_ID,
        "timestamp":    timestamp,
        "nonce":        nonce,
        "outTradeNo":   order_id,
        "subject":      f"EthioEats Order {order_id}",
        "totalAmount":  f"{amount:.2f}",
        "timeoutExpress": "30m",
        "notifyUrl":    TELEBIRR_NOTIFY_URL,
        "returnUrl":    TELEBIRR_RETURN_URL,
        "sign":         signature,
    }).encode('utf-8')

    try:
        req = urllib.request.Request(
            TELEBIRR_BASE_URL,
            data=payload,
            headers={'Content-Type': 'application/json'},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode())
            print(f"  [TELEBIRR] {order_id} -> {result}")
            return {'success': True, 'mode': 'production', **result}
    except Exception as e:
        print(f"  [TELEBIRR ERROR] {e}")
        return {'success': False, 'error': str(e)}

# ══════════════════════════════════════════════════════════════════════════════
# CBE PAYMENT GATEWAY
# ══════════════════════════════════════════════════════════════════════════════
def create_cbe_payment(order_id: str, amount: float, customer_account: str) -> dict:
    """
    Build a CBE Birr payment request.
    Real API: POST to CBE_BASE_URL with OAuth2 token.
    """
    if CBE_SANDBOX:
        return {
            'success':    True,
            'mode':       'sandbox',
            'referenceId': f"CBE-SANDBOX-{order_id}",
            'status':     'PENDING',
            'message':    f'Sandbox CBE transfer of {amount:.2f} ETB initiated.',
        }

    # PRODUCTION: Get OAuth2 token first
    try:
        token_data = urllib.parse.urlencode({
            'grant_type':    'client_credentials',
            'client_id':     CBE_CLIENT_ID,
            'client_secret': CBE_CLIENT_SECRET,
        }).encode()
        token_req = urllib.request.Request(
            f"{CBE_BASE_URL}/oauth/token",
            data=token_data,
            headers={'Content-Type': 'application/x-www-form-urlencoded'},
        )
        with urllib.request.urlopen(token_req, timeout=10) as r:
            token_resp = json.loads(r.read().decode())
        access_token = token_resp['access_token']

        # Now initiate the payment
        pay_payload = json.dumps({
            "merchantId":    CBE_MERCHANT_ID,
            "orderId":       order_id,
            "amount":        f"{amount:.2f}",
            "currency":      "ETB",
            "customerAccount": customer_account,
            "description":   f"EthioEats Order {order_id}",
            "callbackUrl":   CBE_NOTIFY_URL,
        }).encode()
        pay_req = urllib.request.Request(
            f"{CBE_BASE_URL}/payments/initiate",
            data=pay_payload,
            headers={
                'Authorization': f"Bearer {access_token}",
                'Content-Type':  'application/json',
            },
        )
        with urllib.request.urlopen(pay_req, timeout=15) as r:
            result = json.loads(r.read().decode())
        print(f"  [CBE] {order_id} -> {result}")
        return {'success': True, 'mode': 'production', **result}
    except Exception as e:
        print(f"  [CBE ERROR] {e}")
        return {'success': False, 'error': str(e)}

# ══════════════════════════════════════════════════════════════════════════════
# HTTP REQUEST HANDLER
# ══════════════════════════════════════════════════════════════════════════════
class Handler(http.server.SimpleHTTPRequestHandler):

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Cache-Control', 'no-store, no-cache')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(length).decode('utf-8'))

    # ── GET ────────────────────────────────────────────────────────────────
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path   = parsed.path
        params = urllib.parse.parse_qs(parsed.query)

        if path == '/api/orders':
            self.send_json(200, load_json(ORDERS_DB))

        elif path == '/api/my-orders':
            phone  = params.get('phone', [''])[0]
            orders = load_json(ORDERS_DB)
            mine   = [o for o in orders if o.get('phone') == phone]
            self.send_json(200, mine)

        elif path == '/api/users':
            users = load_json(USERS_DB)
            safe  = [{k: v for k, v in u.items() if k != 'password'} for u in users]
            self.send_json(200, safe)

        elif path == '/api/gateway-status':
            self.send_json(200, {
                'telebirr': {
                    'mode':      'sandbox' if TELEBIRR_SANDBOX else 'production',
                    'configured': TELEBIRR_APP_ID != 'your_telebirr_app_id_here',
                },
                'cbe': {
                    'mode':      'sandbox' if CBE_SANDBOX else 'production',
                    'configured': CBE_CLIENT_ID != 'your_cbe_client_id_here',
                },
                'sms': {
                    'enabled':   SMS_ENABLED,
                    'configured': SMS_API_KEY != 'your_africastalking_api_key',
                },
            })

        elif path == '/api/ping':
            self.send_json(200, {'status': 'ok', 'server': 'EthioEats Express v2'})

        else:
            super().do_GET()

    # ── POST ───────────────────────────────────────────────────────────────
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path   = parsed.path

        try:
            data = self.read_body()
        except Exception as e:
            self.send_json(400, {'error': f'Invalid JSON: {e}'})
            return

        # ── REQUEST OTP ───────────────────────────────────────────────────
        if path == '/api/otp/request':
            phone = data.get('phone', '').strip()
            if not phone or len(phone) < 9:
                self.send_json(400, {'error': 'Valid phone number required.'})
                return

            # Rate limit: don't spam OTPs (minimum 60 seconds between requests)
            existing = OTP_STORE.get(phone)
            if existing and time.time() < existing['expires_at'] - (OTP_TTL - 60):
                wait = int(existing['expires_at'] - OTP_TTL + 60 - time.time())
                self.send_json(429, {'error': f'Please wait {wait}s before requesting another OTP.'})
                return

            code   = generate_otp(phone)
            result = send_otp_sms(phone, code)

            if result.get('mode') == 'sandbox':
                # In sandbox — reveal OTP to frontend so user can see it (remove in production!)
                self.send_json(200, {
                    'sent':    True,
                    'mode':    'sandbox',
                    'message': 'OTP sent (sandbox mode — check server console)',
                    'dev_otp': code,   # REMOVE THIS LINE IN PRODUCTION
                    'expires_in': OTP_TTL,
                })
            else:
                self.send_json(200, {
                    'sent':    result.get('sent', False),
                    'mode':    'production',
                    'message': 'OTP sent to your phone via SMS.',
                    'expires_in': OTP_TTL,
                })

        # ── VERIFY OTP ────────────────────────────────────────────────────
        elif path == '/api/otp/verify':
            phone  = data.get('phone', '').strip()
            code   = data.get('code',  '').strip()
            result = verify_otp(phone, code)
            status = 200 if result['valid'] else 400
            self.send_json(status, result)

        # ── INITIATE TELEBIRR PAYMENT ─────────────────────────────────────
        elif path == '/api/payment/telebirr/initiate':
            order_id = data.get('orderId')
            amount   = float(data.get('amount', 0))
            phone    = data.get('phone', '')
            if not order_id or amount <= 0:
                self.send_json(400, {'error': 'orderId and amount required.'})
                return
            result = create_telebirr_payment(order_id, amount, phone)
            self.send_json(200 if result['success'] else 502, result)

        # ── TELEBIRR PAYMENT CALLBACK (webhook from Ethio Telecom) ────────
        elif path == '/api/telebirr/callback':
            print(f"  [TELEBIRR CALLBACK] {json.dumps(data, indent=2)}")
            order_id = data.get('outTradeNo') or data.get('orderId')
            status   = data.get('tradeStatus', 'unknown')
            if order_id and status in ('SUCCESS', 'TRADE_SUCCESS'):
                orders = load_json(ORDERS_DB)
                for o in orders:
                    if o['orderId'] == order_id:
                        o['status']      = 'confirmed'
                        o['paymentRef']  = data.get('transactionNo', '')
                        o['paidAt']      = now_iso()
                        break
                save_json(ORDERS_DB, orders)
            self.send_json(200, {'code': '200', 'message': 'success'})

        # ── INITIATE CBE PAYMENT ──────────────────────────────────────────
        elif path == '/api/payment/cbe/initiate':
            order_id = data.get('orderId')
            amount   = float(data.get('amount', 0))
            account  = data.get('account', '')
            if not order_id or amount <= 0:
                self.send_json(400, {'error': 'orderId and amount required.'})
                return
            result = create_cbe_payment(order_id, amount, account)
            self.send_json(200 if result['success'] else 502, result)

        # ── CBE PAYMENT CALLBACK (webhook from CBE) ────────────────────
        elif path == '/api/cbe/callback':
            print(f"  [CBE CALLBACK] {json.dumps(data, indent=2)}")
            order_id = data.get('orderId')
            status   = data.get('status', '')
            if order_id and status == 'SUCCESS':
                orders = load_json(ORDERS_DB)
                for o in orders:
                    if o['orderId'] == order_id:
                        o['status']     = 'confirmed'
                        o['paymentRef'] = data.get('referenceId', '')
                        o['paidAt']     = now_iso()
                        break
                save_json(ORDERS_DB, orders)
            self.send_json(200, {'status': 'received'})

        # ── REGISTER ──────────────────────────────────────────────────────
        elif path == '/api/register':
            users = load_json(USERS_DB)
            phone = data.get('phone', '').strip()
            if not phone:
                self.send_json(400, {'error': 'Phone number is required.'}); return
            if any(u['phone'] == phone for u in users):
                self.send_json(409, {'error': 'Phone number already registered.'}); return
            user = {
                'fname':    data.get('fname', '').strip(),
                'lname':    data.get('lname', '').strip(),
                'phone':    phone,
                'email':    data.get('email', '').strip(),
                'address':  data.get('address', '').strip(),
                'password': hash_pass(data.get('password', '')),
                'points':   0,
                'joined':   now_iso(),
            }
            users.append(user)
            save_json(USERS_DB, users)
            safe = {k: v for k, v in user.items() if k != 'password'}
            print(f"  [REGISTER] {user['fname']} {user['lname']} | {phone}")
            self.send_json(201, {'user': safe})

        # ── LOGIN ─────────────────────────────────────────────────────────
        elif path == '/api/login':
            users = load_json(USERS_DB)
            phone = data.get('phone', '').strip()
            pw    = hash_pass(data.get('password', ''))
            user  = next((u for u in users if u['phone'] == phone and u['password'] == pw), None)
            if not user:
                user = next((u for u in users if u['phone'] == phone and u.get('password') == data.get('password','')), None)
            if not user:
                self.send_json(401, {'error': 'Incorrect phone number or password.'}); return
            safe = {k: v for k, v in user.items() if k != 'password'}
            print(f"  [LOGIN] {user['fname']} | {phone}")
            self.send_json(200, {'user': safe})

        # ── PLACE ORDER ───────────────────────────────────────────────────
        elif path == '/api/order':
            orders = load_json(ORDERS_DB)
            order  = data
            if 'orderId' not in order:
                self.send_json(400, {'error': 'Missing orderId.'}); return
            if any(o['orderId'] == order['orderId'] for o in orders):
                self.send_json(200, {'status': 'already_exists'}); return
            orders.insert(0, order)
            save_json(ORDERS_DB, orders)
            phone = order.get('phone', '')
            if phone:
                users = load_json(USERS_DB)
                for u in users:
                    if u['phone'] == phone:
                        u['points'] = u.get('points', 0) + int(order.get('total', 0) / 10)
                        break
                save_json(USERS_DB, users)
            print(f"  [ORDER] {order['orderId']} | {order.get('custName')} | {order.get('total')} ETB | {order.get('provider')}")
            self.send_json(200, {'status': 'saved', 'orderId': order['orderId']})

        # ── UPDATE ORDER STATUS ───────────────────────────────────────────
        elif path == '/api/order-status':
            orders   = load_json(ORDERS_DB)
            order_id = data.get('orderId')
            status   = data.get('status')
            for o in orders:
                if o['orderId'] == order_id:
                    o['status'] = status
                    save_json(ORDERS_DB, orders)
                    print(f"  [STATUS] {order_id} -> {status}")
                    self.send_json(200, {'status': 'updated'}); return
            self.send_json(404, {'error': 'Order not found.'})

        # ── UPDATE USER ───────────────────────────────────────────────────
        elif path == '/api/update-user':
            users = load_json(USERS_DB)
            phone = data.get('phone', '')
            for i, u in enumerate(users):
                if u['phone'] == phone:
                    users[i].update({k: data[k] for k in ('fname','lname','email','address') if k in data})
                    save_json(USERS_DB, users)
                    self.send_json(200, {'status': 'updated'}); return
            self.send_json(404, {'error': 'User not found.'})

        else:
            self.send_json(404, {'error': 'API route not found.'})

    def log_message(self, fmt, *args):
        print(f"  {self.address_string()} {fmt % args}")


# ══════════════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════════════
if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    for db in [ORDERS_DB, USERS_DB]:
        if not os.path.exists(db):
            save_json(db, [])

    httpd = http.server.HTTPServer(('', PORT), Handler)
    mode = "SANDBOX" if TELEBIRR_SANDBOX else "PRODUCTION"
    sms  = "ENABLED" if SMS_ENABLED else "CONSOLE-ONLY"
    print("")
    print("  =====================================================")
    print("  EthioEats Express  --  Full Stack Server v2")
    print("  =====================================================")
    print(f"  Website  :  http://localhost:{PORT}")
    print(f"  Admin    :  http://localhost:{PORT}/client.html")
    print(f"  Account  :  http://localhost:{PORT}/customer.html")
    print(f"  Gateway  :  {mode}  |  SMS: {sms}")
    print(f"  OTP API  :  POST /api/otp/request  &  /api/otp/verify")
    print(f"  Telebirr :  POST /api/payment/telebirr/initiate")
    print(f"  CBE      :  POST /api/payment/cbe/initiate")
    print("  =====================================================")
    print("  Press Ctrl+C to stop")
    print("")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped.")
        httpd.server_close()
        sys.exit(0)
