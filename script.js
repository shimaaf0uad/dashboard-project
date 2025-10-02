 // state
let users = [];
let filtered = [];
let loading = true;
let error = null;
let currentPage = 1;
const perPage = 5;
const api = "https://jsonplaceholder.typicode.com/users";

// UI refs
const statusArea = document.getElementById("statusArea");
const tbody = document.getElementById("userTableBody");
const searchInput = document.getElementById("search");
const detailsDiv = document.getElementById("details");
const totalCount = document.getElementById("totalCount");
const rangeText = document.getElementById("rangeText");
const paginationDiv = document.getElementById("pagination");
const addFormCard = document.getElementById("addFormCard");

// theme toggle
const toggleThemeBtn = document.getElementById("toggleTheme");
toggleThemeBtn.addEventListener("click", ()=> {
  document.documentElement.classList.toggle("dark");
  toggleThemeBtn.textContent = document.documentElement.classList.contains("dark") ? "Light" : "Dark";
});

// show add form
document.getElementById("showAddForm").addEventListener("click", ()=> {
  addFormCard.style.display = "block";
  addFormCard.scrollIntoView({behavior:"smooth"});
});
document.getElementById("cancelAdd").addEventListener("click", ()=> {
  addFormCard.style.display = "none";
  document.getElementById("addUserForm").reset();
});

// status render
function renderStatus(){
  statusArea.innerHTML = "";
  if(loading){
    statusArea.innerHTML = `<div class="status loading"><div class="spinner"></div><div>Loading users...</div></div>`;
    return;
  }
  if(error){
    statusArea.innerHTML = `<div class="status" style="border:1px solid var(--danger);color:var(--danger)">${error} <button id="retryBtn" class="ghost">Retry</button></div>`;
    document.getElementById("retryBtn").addEventListener("click", ()=> { fetchUsers(); });
    return;
  }
}

// fetch users
function fetchUsers(){
  loading = true; error = null; renderStatus();
  fetch(api)
    .then(res=>{
      if(!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    })
    .then(data=>{
      users = data;
      applyFilterAndRender();
      loading = false;
      renderStatus();
    })
    .catch(err=>{
      error = err.message || "Unknown error";
      loading = false;
      renderStatus();
    });
}

// render table (with pagination)
function renderTable(data){
  tbody.innerHTML = "";
  if(data.length === 0){
    tbody.innerHTML = `<tr><td colspan="3" style="color:var(--muted)">No users found</td></tr>`;
    totalCount.textContent = `Users: 0`;
    rangeText.textContent = `0`;
    paginationDiv.innerHTML = "";
    detailsDiv.innerHTML = "";
    return;
  }
  const start = (currentPage-1)*perPage;
  const pageData = data.slice(start, start+perPage);
  pageData.forEach(u=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.company?.name || "")}</td>`;
    tr.addEventListener("click", ()=> showDetails(u));
    tbody.appendChild(tr);
  });
  totalCount.textContent = `Users: ${data.length}`;
  rangeText.textContent = `${Math.min(start+1, data.length)} - ${Math.min(start+perPage, data.length)} of ${data.length}`;
  renderPagination(data.length);
}

// pagination
function renderPagination(totalItems){
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  paginationDiv.innerHTML = "";
  const addBtn = (label, disabled, cls, onClick) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = "page-btn " + (cls||"");
    if(disabled) { b.disabled = true; b.style.opacity = 0.5; }
    b.addEventListener("click", onClick);
    paginationDiv.appendChild(b);
  };
  addBtn("Prev", currentPage === 1, "", ()=> { currentPage = Math.max(1, currentPage-1); renderTable(filtered); });
  for(let p=1;p<=totalPages;p++){
    addBtn(p, false, p===currentPage ? "active" : "", ()=> { currentPage = p; renderTable(filtered); });
  }
  addBtn("Next", currentPage === totalPages, "", ()=> { currentPage = Math.min(totalPages, currentPage+1); renderTable(filtered); });
}

// details
function showDetails(u){
  detailsDiv.innerHTML = `
    <div style="padding:10px;border-radius:8px;background:var(--card)">
      <h3 style="margin:0 0 8px 0">${escapeHtml(u.name)} Details</h3>
      <p><b>Email:</b> ${escapeHtml(u.email)}</p>
      <p><b>Phone:</b> ${escapeHtml(u.phone || "")}</p>
      <p><b>Website:</b> <a href="http://${escapeHtml(u.website||'')}" target="_blank">${escapeHtml(u.website||'')}</a></p>
      <p><b>Address:</b> ${escapeHtml(u.address?.street || "")}, ${escapeHtml(u.address?.city || "")}</p>
    </div>
  `;
  detailsDiv.scrollIntoView({behavior:"smooth"});
}

// search filter
searchInput.addEventListener("input", ()=> {
  currentPage = 1;
  applyFilterAndRender();
});

function applyFilterAndRender(){
  const q = (searchInput.value || "").toLowerCase().trim();
  filtered = users.filter(u => (u.name||"").toLowerCase().includes(q) || (u.email||"").toLowerCase().includes(q));
  renderTable(filtered);
}

// add user form
document.getElementById("addUserForm").addEventListener("submit", e=>{
  e.preventDefault();
  const f = e.target;
  const newUser = {
    name: f.name.value.trim(),
    email: f.email.value.trim(),
    company: { name: f.company.value.trim() || "" },
    phone: f.phone.value.trim() || "",
    website: f.website.value.trim() || "",
    address: { street: f.street.value.trim() || "", city: f.city.value.trim() || "" }
  };
  const prev = statusArea.innerHTML;
  statusArea.innerHTML = `<div class="status loading"><div class="spinner"></div><div>Adding user...</div></div>`;
  fetch(api, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(newUser)
  })
  .then(res => res.json())
  .then(created => {
    created.company = created.company || newUser.company;
    created.address = created.address || newUser.address;
    users.unshift(created);
    addFormCard.style.display = "none";
    f.reset();
    currentPage = 1;
    applyFilterAndRender();
    statusArea.innerHTML = `<div class="status" style="color:green">User added (fake POST) — shows locally.</div>`;
    setTimeout(()=> renderStatus(), 1800);
  })
  .catch(err=>{
    statusArea.innerHTML = `<div class="status" style="color:var(--danger)">Failed to add user: ${err.message}</div>`;
  });
});

// utils
function escapeHtml(s){ if(!s) return ""; return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }

// init
fetchUsers();
