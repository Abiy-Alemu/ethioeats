// ============================================================
// ETHIOEATS EXPRESS — customer.js (Customer Portal)
// ============================================================

const $ = id => document.getElementById(id);

let currentUser = JSON.parse(localStorage.getItem("ee_user") || "null");
let myOrders    = [];
let addresses   = [];

// ── AUTH GATE ──────────────────────────────────────────────
function initGate() {
  if (!currentUser) {
    // Hide all normal views, show gate
    ["view-profile","view-orders","view-loyalty","view-addresses"]
      .forEach(id => { const el = $(id); if (el) el.style.display = "none"; });
    $("view-gate").style.display = "block";
    $("dash-user-name").textContent = "Not logged in";
    return false;
  }
  $("view-gate").style.display = "none";
  return true;
}

// ── TOPBAR ─────────────────────────────────────────────────
function renderTopbar() {
  if (!currentUser) return;
  $("dash-avatar").textContent    = currentUser.fname[0].toUpperCase();
  $("dash-user-name").textContent = `${currentUser.fname} ${currentUser.lname}`;
}

$("dash-logout-btn").addEventListener("click", () => {
  localStorage.removeItem("ee_user");
  window.location.href = "index.html";
});

// ── VIEW SWITCHING ─────────────────────────────────────────
function switchView(viewId) {
  ["view-profile","view-orders","view-loyalty","view-addresses","view-gate"]
    .forEach(id => { const el = $(id); if (el) el.style.display = "none"; });
  document.querySelectorAll(".dash-nav-item").forEach(b => b.classList.remove("active"));
  const target = $(viewId);
  if (target) target.style.display = "block";
  const btn = document.querySelector(`.dash-nav-item[data-view="${viewId.replace("view-","")}"]`);
  if (btn) btn.classList.add("active");
  const titles = {
    "view-profile":"My Profile","view-orders":"My Orders",
    "view-loyalty":"Loyalty Points","view-addresses":"Saved Addresses"
  };
  $("topbar-title").textContent = titles[viewId] || "My Account";

  if (viewId === "view-orders")    renderMyOrders();
  if (viewId === "view-loyalty")   renderLoyalty();
  if (viewId === "view-addresses") renderAddresses();
}

document.querySelectorAll(".dash-nav-item[data-view]").forEach(btn =>
  btn.addEventListener("click", () => switchView("view-" + btn.dataset.view)));

// ── LOAD DATA ──────────────────────────────────────────────
async function loadMyOrders() {
  const all = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  myOrders = all.filter(o =>
    o.phone === currentUser.phone ||
    o.custName.toLowerCase().includes(currentUser.fname.toLowerCase())
  );
  // Also try server
  try {
    const res = await fetch(`/api/my-orders?phone=${encodeURIComponent(currentUser.phone)}`);
    if (res.ok) {
      const serverOrders = await res.json();
      // Merge — server is source of truth for status
      serverOrders.forEach(so => {
        const li = myOrders.findIndex(o => o.orderId === so.orderId);
        if (li >= 0) myOrders[li].status = so.status;
        else myOrders.push(so);
      });
    }
  } catch {}
}

// ── PROFILE ────────────────────────────────────────────────
function renderProfile() {
  $("profile-big-avatar").textContent  = currentUser.fname[0].toUpperCase();
  $("profile-full-name").textContent   = `${currentUser.fname} ${currentUser.lname}`;
  $("profile-phone-display").textContent = currentUser.phone;
  $("profile-email").textContent       = currentUser.email   || "—";
  $("profile-address").textContent     = currentUser.address || "—";
  $("profile-joined").textContent      = currentUser.joined
    ? new Date(currentUser.joined).toLocaleDateString("en-ET") : "—";
  $("profile-loyalty-pts").innerHTML   =
    `<span class="loyalty-pts" style="font-size:0.85rem;">⭐ ${currentUser.points || 0} Loyalty Points</span>`;

  // Fill edit form
  $("edit-fname").value   = currentUser.fname   || "";
  $("edit-lname").value   = currentUser.lname   || "";
  $("edit-phone").value   = currentUser.phone   || "";
  $("edit-email").value   = currentUser.email   || "";
  $("edit-address").value = currentUser.address || "";

  addresses = JSON.parse(localStorage.getItem(`ee_addr_${currentUser.phone}`) || "[]");
  if (currentUser.address && !addresses.includes(currentUser.address))
    addresses.unshift(currentUser.address);
}

$("edit-profile-form").addEventListener("submit", e => {
  e.preventDefault();
  currentUser.fname   = $("edit-fname").value.trim() || currentUser.fname;
  currentUser.lname   = $("edit-lname").value.trim() || currentUser.lname;
  currentUser.email   = $("edit-email").value.trim();
  currentUser.address = $("edit-address").value.trim();
  localStorage.setItem("ee_user", JSON.stringify(currentUser));
  // Update in users list
  const users = JSON.parse(localStorage.getItem("ee_users") || "[]");
  const idx = users.findIndex(u => u.phone === currentUser.phone);
  if (idx >= 0) { users[idx] = { ...users[idx], ...currentUser }; localStorage.setItem("ee_users", JSON.stringify(users)); }
  // Server sync
  fetch("/api/update-user", {
    method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(currentUser)
  }).catch(() => {});
  const msg = $("edit-msg");
  msg.textContent = "Profile saved successfully!";
  msg.style.display = "block";
  renderProfile();
  renderTopbar();
  setTimeout(() => msg.style.display = "none", 3000);
});

// ── MY ORDERS ─────────────────────────────────────────────
function renderMyOrders(filter = "") {
  const tbody = $("my-orders-body");
  let orders = myOrders;
  if (filter) orders = orders.filter(o =>
    o.orderId.toLowerCase().includes(filter) ||
    (o.items||[]).join(",").toLowerCase().includes(filter));

  if (!orders.length) {
    tbody.innerHTML = `<tr class="no-data-row"><td colspan="8">
      ${filter ? "No orders match your search." : 'No orders yet. <a href="index.html" style="color:var(--orange);">Order now →</a>'}
    </td></tr>`;
    return;
  }
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><span class="order-id">${o.orderId}</span></td>
      <td style="font-size:0.78rem;">${(o.items||[]).slice(0,3).join(", ")}${(o.items||[]).length>3 ? "…" : ""}</td>
      <td><strong>${(o.total||0).toFixed(2)} ETB</strong></td>
      <td>${o.provider}</td>
      <td>${o.orderType === "delivery" ? "🛵 Delivery" : "🏃 Takeaway"}</td>
      <td><span class="status-pill status-${o.status}">${o.status}</span></td>
      <td style="color:var(--muted);font-size:0.75rem;">${o.date}</td>
      <td>
        <a href="index.html#track" class="btn-primary" style="font-size:0.72rem;padding:0.3rem 0.7rem;"
          onclick="sessionStorage.setItem('track_ref','${o.orderId}')">Track</a>
      </td>
    </tr>`).join("");
}

$("my-orders-search").addEventListener("input", e =>
  renderMyOrders(e.target.value.toLowerCase()));

// ── LOYALTY ────────────────────────────────────────────────
function renderLoyalty() {
  const pts   = currentUser.points || 0;
  const value = pts; // 1 pt = 1 ETB
  $("loy-points").textContent = pts;
  $("loy-value").textContent  = `${value} ETB`;

  let tier = "Bronze", tierColor = "#cd7f32", nextTier = "Silver", nextAt = 500;
  if (pts >= 2000) { tier = "Platinum"; tierColor = "#e5e4e2"; nextTier = "—"; nextAt = 0; }
  else if (pts >= 1000) { tier = "Gold"; tierColor = "#ffd700"; nextTier = "Platinum"; nextAt = 2000; }
  else if (pts >= 500)  { tier = "Silver"; tierColor = "#c0c0c0"; nextTier = "Gold"; nextAt = 1000; }

  $("loy-tier-info").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:0.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:0.25rem;">Your Tier</div>
        <div style="font-size:1.5rem;font-weight:800;color:${tierColor};">${tier} Member</div>
        ${nextAt ? `<div style="font-size:0.78rem;color:var(--muted);margin-top:0.25rem;">${nextAt - pts} pts to ${nextTier}</div>` : "<div style='font-size:0.78rem;color:var(--muted);'>Top tier!</div>"}
      </div>
      <div style="font-size:3rem;">${tier==="Platinum" ? "💎" : tier==="Gold" ? "🥇" : tier==="Silver" ? "🥈" : "🥉"}</div>
    </div>`;
}

// ── ADDRESSES ─────────────────────────────────────────────
function renderAddresses() {
  const list = $("address-list");
  if (!addresses.length) {
    list.innerHTML = `<p style="color:var(--muted);font-size:0.85rem;">No saved addresses yet.</p>`;
    return;
  }
  list.innerHTML = addresses.map((addr, i) => `
    <div style="display:flex;align-items:center;gap:0.75rem;background:var(--card2);border:1px solid var(--border);border-radius:var(--r-sm);padding:0.85rem 1rem;">
      <span style="font-size:1.25rem;">📍</span>
      <span style="flex:1;font-size:0.88rem;">${addr}</span>
      <button onclick="removeAddress(${i})" style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);color:#ef4444;padding:0.25rem 0.65rem;border-radius:6px;cursor:pointer;font-size:0.75rem;font-family:var(--font);">Remove</button>
    </div>`).join("");
}

function removeAddress(i) {
  addresses.splice(i, 1);
  localStorage.setItem(`ee_addr_${currentUser.phone}`, JSON.stringify(addresses));
  renderAddresses();
}

$("add-address-form").addEventListener("submit", e => {
  e.preventDefault();
  const val = $("new-address-inp").value.trim();
  if (!val) return;
  addresses.push(val);
  localStorage.setItem(`ee_addr_${currentUser.phone}`, JSON.stringify(addresses));
  $("new-address-inp").value = "";
  renderAddresses();
});

// ── INIT ──────────────────────────────────────────────────
if (!initGate()) {
  // Not logged in — stop here
} else {
  renderTopbar();
  renderProfile();
  loadMyOrders().then(() => {});
  // Start on profile view
  switchView("view-profile");
}
