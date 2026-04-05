
const FARMS = ["La centrale agricole", "Thomas et Arthur", "Rollplay", "Routier", "Julien", "Oxi", "Champion", "Événement", "Vignoble d'hyrion", "La Mumu", "Supercat"];
const DEFAULT_STOCKS = ["Blé", "Orge", "Colza", "Maïs", "Tournesol", "Soja", "Pomme de terre", "Betterave", "Coton", "Canne à sucre", "Ensilage", "Herbe", "Paille", "Foin", "Lait", "Fumier", "Lisier", "Bois", "Planches", "Copeaux"];
const CATALOG_CATEGORIES = ["Tracteurs", "Remorques", "Charrues", "Cultivateurs", "Planteuses", "Semoirs", "Moissonneuses-batteuses", "Barres de coupe", "Ensileuses", "Camions", "Chargeuses", "Élevage", "Forestières", "Outils divers", "Location"];
const FARM_PASSWORD = "12345";

function read(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  }catch(e){ return fallback; }
}
function write(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
function uid(){ return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36); }
function fmt(n){ return Number(n || 0).toLocaleString("fr-FR"); }
function slugify(v){
  return String(v).normalize("NFD").replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').toLowerCase();
}

function initData(){
  let farms = read("fs_farms", null);
  if(!farms){
    farms = {};
    FARMS.forEach(name => farms[name] = { password: FARM_PASSWORD, stocks: {} });
    write("fs_farms", farms);
  }
  if(!read("fs_custom_stocks", null)) write("fs_custom_stocks", []);
  if(!read("fs_requests", null)) write("fs_requests", []);
  if(!read("fs_quotes", null)) write("fs_quotes", []);
  if(!read("fs_invoices", null)) write("fs_invoices", []);
  if(!read("fs_notifications", null)) write("fs_notifications", []);
  if(!read("fs_catalog", null)){
    write("fs_catalog", [
      {id:uid(), name:"Fendt 728 Vario", category:"Tracteurs", price:285000, hours:0, toolInfo:"Tracteur polyvalent", image:""},
      {id:uid(), name:"Benne agricole", category:"Remorques", price:54000, hours:0, toolInfo:"Remorque gros volume", image:""},
      {id:uid(), name:"Planteuse occasion", category:"Location", price:88000, hours:12.5, toolInfo:"Machine utilisée", image:""}
    ]);
  }
}

function allStocks(){ return [...new Set([...DEFAULT_STOCKS, ...read("fs_custom_stocks", [])])]; }
function getFarms(){ return read("fs_farms", {}); }
function saveFarms(v){ write("fs_farms", v); }
function getCurrentFarm(){ return localStorage.getItem("fs_current_farm"); }
function getRequests(){ return read("fs_requests", []); }
function saveRequests(v){ write("fs_requests", v); }
function getQuotes(){ return read("fs_quotes", []); }
function saveQuotes(v){ write("fs_quotes", v); }
function getInvoices(){ return read("fs_invoices", []); }
function saveInvoices(v){ write("fs_invoices", v); }
function getNotifications(){ return read("fs_notifications", []); }
function saveNotifications(v){ write("fs_notifications", v); }
function getCatalog(){ return read("fs_catalog", []); }
function saveCatalog(v){ write("fs_catalog", v); }

function showNav(){
  const nav = document.getElementById("sessionNav");
  if(!nav) return;
  let extra = "";
  const current = getCurrentFarm();
  if(current) extra = '<button onclick="goCurrentFarm()">' + current + '</button><button onclick="logoutFarm()">Déconnexion ferme</button>';
  nav.innerHTML = '<a href="index.html">Accueil</a><a href="fermes.html">Fermes</a><a href="catalogue.html">Catalogue</a><a href="admin.html">Panel Admin</a>' + extra;
}
function goCurrentFarm(){ window.location.href = "ferme.html"; }
function logoutFarm(){ localStorage.removeItem("fs_current_farm"); window.location.href = "fermes.html"; }

function addNotification(targetFarm, message){
  const list = getNotifications();
  list.push({ id: uid(), farm: targetFarm, message: message, createdAt: new Date().toLocaleString("fr-FR") });
  saveNotifications(list);
}

function renderHome(){
  const stats = document.getElementById("homeStats");
  if(!stats) return;
  stats.innerHTML =
    '<div class="stat">Fermes<b>' + FARMS.length + '</b></div>' +
    '<div class="stat">Demandes<b>' + getRequests().length + '</b></div>' +
    '<div class="stat">Devis<b>' + getQuotes().length + '</b></div>' +
    '<div class="stat">Factures<b>' + getInvoices().length + '</b></div>';
}

function renderFarmsPage(){
  const wrap = document.getElementById("farmsWrap");
  if(!wrap) return;
  wrap.innerHTML = FARMS.map(name => `
    <div class="farm-card">
      <h3>${name}</h3>
      <p class="muted">Mot de passe de base : 12345</p>
      <button data-farm="${name}">Ouvrir cette ferme</button>
    </div>
  `).join('');
  wrap.querySelectorAll('button[data-farm]').forEach(btn => {
    btn.onclick = () => openFarmLogin(btn.getAttribute('data-farm'));
  });
}
function openFarmLogin(name){
  const box = document.getElementById("farmLoginBox");
  if(!box) return;
  box.classList.remove("hidden");
  document.getElementById("farmLoginName").value = name;
  document.getElementById("farmLoginLabel").innerText = name;
  document.getElementById("farmLoginPassword").value = "";
}
function loginFarm(){
  const name = document.getElementById("farmLoginName").value;
  const pass = document.getElementById("farmLoginPassword").value;
  const farms = getFarms();
  if(!farms[name]) return alert("Ferme introuvable");
  if(pass !== farms[name].password) return alert("Mot de passe incorrect");
  localStorage.setItem("fs_current_farm", name);
  window.location.href = "ferme.html";
}

function renderFarmPage(){
  const title = document.getElementById("farmTitle");
  if(!title) return;
  const current = getCurrentFarm();
  if(!current){ window.location.href = "fermes.html"; return; }
  title.innerText = current;
  renderStocks();
  renderRequests();
  renderQuotes();
  renderInvoices();
  renderNotifications();
}
function renderStocks(){
  const wrap = document.getElementById("stocksWrap");
  if(!wrap) return;
  const current = getCurrentFarm();
  const farms = getFarms();
  const store = farms[current] ? farms[current].stocks || {} : {};
  wrap.innerHTML = allStocks().map(name => {
    const key = slugify(name);
    const value = store[key] || "";
    return `<div class="stock-row"><label for="${key}">${name}</label><input id="${key}" type="number" value="${value}" onchange="saveStock('${key}')"></div>`;
  }).join('');
}
function saveStock(key){
  const current = getCurrentFarm();
  const farms = getFarms();
  if(!farms[current]) return;
  farms[current].stocks[key] = document.getElementById(key).value;
  saveFarms(farms);
}
function changePassword(){
  const current = getCurrentFarm();
  const farms = getFarms();
  const oldPwd = document.getElementById("oldPwd").value;
  const newPwd = document.getElementById("newPwd").value;
  const confirmPwd = document.getElementById("confirmPwd").value;
  if(!farms[current]) return;
  if(oldPwd !== farms[current].password) return alert("Ancien mot de passe incorrect");
  if(!newPwd) return alert("Entre un nouveau mot de passe");
  if(newPwd !== confirmPwd) return alert("La confirmation ne correspond pas");
  farms[current].password = newPwd;
  saveFarms(farms);
  document.getElementById("oldPwd").value = "";
  document.getElementById("newPwd").value = "";
  document.getElementById("confirmPwd").value = "";
  alert("Mot de passe changé");
}

function rewardTypeChanged(){
  const select = document.getElementById("requestRewardType");
  if(!select) return;
  document.getElementById("rewardMoneyWrap").classList.toggle("hidden", select.value !== "ARGENT");
  document.getElementById("rewardTextWrap").classList.toggle("hidden", select.value !== "RECOMPENSE");
}
function rewardHTML(r){
  if(r.rewardType === "ARGENT") return '<div class="small muted"><strong>Offre :</strong> ' + fmt(r.rewardAmount) + ' €</div>';
  if(r.rewardType === "RECOMPENSE") return '<div class="small muted"><strong>Récompense :</strong> ' + (r.rewardText || '-') + '</div>';
  return '';
}
function createRequest(){
  const current = getCurrentFarm();
  const rewardType = document.getElementById("requestRewardType").value;
  const obj = {
    id: uid(),
    farm: current,
    title: document.getElementById("requestTitle").value || "Nouvelle demande",
    product: document.getElementById("requestProduct").value || "Produit",
    quantity: Number(document.getElementById("requestQuantity").value || 0),
    unit: document.getElementById("requestUnit").value,
    details: document.getElementById("requestDetails").value || "",
    rewardType: rewardType,
    rewardAmount: rewardType === "ARGENT" ? Number(document.getElementById("requestRewardMoney").value || 0) : 0,
    rewardText: rewardType === "RECOMPENSE" ? document.getElementById("requestRewardText").value || "" : "",
    status: "EN_ATTENTE",
    acceptedBy: "",
    refusedBy: [],
    createdAt: new Date().toLocaleString("fr-FR")
  };
  const list = getRequests();
  list.push(obj);
  saveRequests(list);
  renderRequests();
  alert("Demande créée");
}
function acceptRequest(id){
  const current = getCurrentFarm();
  const list = getRequests();
  const req = list.find(x => x.id === id);
  if(!req) return;
  if(req.farm === current) return alert("Tu ne peux pas accepter ta propre demande");
  req.status = "ACCEPTEE";
  req.acceptedBy = current;
  saveRequests(list);
  addNotification(req.farm, current + " a accepté votre demande : " + req.product + " • " + fmt(req.quantity) + " " + req.unit + ".");
  renderRequests();
}
function refuseRequest(id){
  const current = getCurrentFarm();
  const list = getRequests();
  const req = list.find(x => x.id === id);
  if(!req) return;
  if(req.farm === current) return alert("Tu ne peux pas refuser ta propre demande");
  req.refusedBy = req.refusedBy || [];
  if(!req.refusedBy.includes(current)) req.refusedBy.push(current);
  const others = FARMS.filter(n => n !== req.farm);
  if(others.every(n => req.refusedBy.includes(n))){
    req.status = "REFUSEE_PAR_TOUS";
    addNotification(req.farm, "Toutes les fermes ont refusé votre demande : " + req.product + " • " + fmt(req.quantity) + " " + req.unit + ".");
  }
  saveRequests(list);
  renderRequests();
}
function deleteRequest(id){
  const current = getCurrentFarm();
  let list = getRequests();
  const req = list.find(x => x.id === id);
  if(!req) return;
  if(req.farm !== current) return alert("Seule la ferme créatrice peut supprimer");
  list = list.filter(x => x.id !== id);
  saveRequests(list);
  renderRequests();
}
function renderRequests(){
  const wrap = document.getElementById("requestsList");
  if(!wrap) return;
  const current = getCurrentFarm();
  const list = getRequests().slice().reverse();
  wrap.innerHTML = list.length ? list.map(r => {
    let actions = '';
    if(r.farm !== current && r.status === "EN_ATTENTE"){
      actions += '<button onclick="acceptRequest(' + JSON.stringify(r.id) + ')">Accepter</button>';
      actions += '<button class="btn-yellow" onclick="refuseRequest(' + JSON.stringify(r.id) + ')">Refuser</button>';
    }
    if(r.farm === current){
      actions += '<button class="btn-red" onclick="deleteRequest(' + JSON.stringify(r.id) + ')">Supprimer</button>';
    }
    return '<div class="item"><strong>' + r.title + '</strong><div class="badges">' +
      '<span class="badge">Ferme : ' + r.farm + '</span><span class="badge">Produit : ' + r.product + '</span>' +
      '<span class="badge">Quantité : ' + fmt(r.quantity) + ' ' + r.unit + '</span><span class="badge">Statut : ' + r.status + '</span></div>' +
      '<div class="muted">' + (r.details || '') + '</div>' + rewardHTML(r) +
      (r.acceptedBy ? '<div class="small muted">Acceptée par : ' + r.acceptedBy + '</div>' : '') +
      '<div class="small muted">Créée le : ' + r.createdAt + '</div><div class="item-actions">' + actions + '</div></div>';
  }).join('') : '<div class="item">Aucune demande</div>';
}

function createQuote(){
  const current = getCurrentFarm();
  const list = getQuotes();
  list.push({
    id: uid(),
    fromFarm: current,
    toFarm: document.getElementById("quoteToFarm").value,
    product: document.getElementById("quoteProduct").value || "Produit",
    quantity: Number(document.getElementById("quoteQuantity").value || 0),
    unit: document.getElementById("quoteUnit").value || "u",
    unitPrice: Number(document.getElementById("quotePrice").value || 0),
    status: "EN_ATTENTE",
    createdAt: new Date().toLocaleString("fr-FR")
  });
  saveQuotes(list);
  renderQuotes();
  alert("Devis créé");
}
function setQuoteStatus(id, status){
  const list = getQuotes();
  const q = list.find(x => x.id === id);
  if(!q) return;
  q.status = status;
  saveQuotes(list);
  addNotification(q.fromFarm, q.toFarm + (status === "ACCEPTE" ? " a accepté votre devis." : " a refusé votre devis."));
  renderQuotes();
}
function renderQuotes(){
  const wrap = document.getElementById("quotesList");
  if(!wrap) return;
  const current = getCurrentFarm();
  const select = document.getElementById("quoteToFarm");
  if(select) select.innerHTML = FARMS.filter(n => n !== current).map(n => '<option value="' + n + '">' + n + '</option>').join('');
  const list = getQuotes().filter(q => q.fromFarm === current || q.toFarm === current).reverse();
  wrap.innerHTML = list.length ? list.map(q => {
    let actions = '';
    if(q.toFarm === current && q.status === "EN_ATTENTE"){
      actions += '<button onclick="setQuoteStatus(' + JSON.stringify(q.id) + ',\\'ACCEPTE\\')">Accepter</button>';
      actions += '<button class="btn-yellow" onclick="setQuoteStatus(' + JSON.stringify(q.id) + ',\\'REFUSE\\')">Refuser</button>';
    }
    return '<div class="item"><strong>Devis • ' + q.product + '</strong><div class="badges">' +
      '<span class="badge">De : ' + q.fromFarm + '</span><span class="badge">Vers : ' + q.toFarm + '</span>' +
      '<span class="badge">' + fmt(q.quantity) + ' ' + q.unit + '</span><span class="badge">' + fmt(q.unitPrice) + ' € / ' + q.unit + '</span><span class="badge">Statut : ' + q.status + '</span></div>' +
      '<div class="small muted">Total : ' + fmt(Number(q.quantity) * Number(q.unitPrice)) + ' €</div><div class="item-actions">' + actions + '</div></div>';
  }).join('') : '<div class="item">Aucun devis</div>';
}

function createInvoice(){
  const current = getCurrentFarm();
  const list = getInvoices();
  list.push({
    id: uid(),
    fromFarm: current,
    toFarm: document.getElementById("invoiceToFarm").value,
    product: document.getElementById("invoiceProduct").value || "Produit",
    quantity: Number(document.getElementById("invoiceQuantity").value || 0),
    unit: document.getElementById("invoiceUnit").value || "u",
    unitPrice: Number(document.getElementById("invoicePrice").value || 0),
    status: "NON_PAYE",
    createdAt: new Date().toLocaleString("fr-FR")
  });
  saveInvoices(list);
  renderInvoices();
  alert("Facture créée");
}
function setInvoiceStatus(id, status){
  const list = getInvoices();
  const inv = list.find(x => x.id === id);
  if(!inv) return;
  inv.status = status;
  saveInvoices(list);
  if(status === "PAYE"){
    const total = Number(inv.quantity) * Number(inv.unitPrice);
    addNotification(inv.fromFarm, inv.toFarm + " a payé votre facture de " + fmt(total) + " €.");
  }
  renderInvoices();
}
function renderInvoices(){
  const wrap = document.getElementById("invoicesList");
  if(!wrap) return;
  const current = getCurrentFarm();
  const select = document.getElementById("invoiceToFarm");
  if(select) select.innerHTML = FARMS.filter(n => n !== current).map(n => '<option value="' + n + '">' + n + '</option>').join('');
  const list = getInvoices().filter(i => i.fromFarm === current || i.toFarm === current).reverse();
  wrap.innerHTML = list.length ? list.map(i => {
    let actions = '';
    if(i.toFarm === current && i.status === "NON_PAYE"){
      actions += '<button onclick="setInvoiceStatus(' + JSON.stringify(i.id) + ',\\'PAYE\\')">Payer</button>';
    }
    return '<div class="item"><strong>Facture • ' + i.product + '</strong><div class="badges">' +
      '<span class="badge">De : ' + i.fromFarm + '</span><span class="badge">Vers : ' + i.toFarm + '</span>' +
      '<span class="badge">' + fmt(i.quantity) + ' ' + i.unit + '</span><span class="badge">' + fmt(i.unitPrice) + ' € / ' + i.unit + '</span><span class="badge">Statut : ' + i.status + '</span></div>' +
      '<div class="small muted">Total : ' + fmt(Number(i.quantity) * Number(i.unitPrice)) + ' €</div><div class="item-actions">' + actions + '</div></div>';
  }).join('') : '<div class="item">Aucune facture</div>';
}

function renderNotifications(){
  const wrap = document.getElementById("notificationsList");
  if(!wrap) return;
  const current = getCurrentFarm();
  const list = getNotifications().filter(n => n.farm === current).reverse();
  wrap.innerHTML = list.length ? list.map(n => '<div class="item"><strong>Notification</strong><div class="muted">' + n.message + '</div><div class="small muted">' + n.createdAt + '</div></div>').join('') : '<div class="item">Aucune notification</div>';
}

function renderCatalog(){
  const wrap = document.getElementById("catalogList");
  if(!wrap) return;
  const filter = document.getElementById("catalogCategory");
  if(filter && !filter.dataset.ready){
    filter.innerHTML = '<option value="TOUS">Toutes les catégories</option>' + CATALOG_CATEGORIES.map(c => '<option value="' + c + '">' + c + '</option>').join('');
    filter.dataset.ready = "1";
  }
  const selected = filter ? filter.value : "TOUS";
  const all = getCatalog();
  const general = all.filter(item => selected === "TOUS" ? (item.category !== "Location" && Number(item.hours || 0) <= 0) : item.category === selected);
  wrap.innerHTML = general.length ? general.map(item => {
    const img = item.image ? '<img src="' + item.image + '" alt="' + item.name + '">' : '<span class="muted">Aucune image</span>';
    return '<div class="catalog-card"><div class="catalog-image">' + img + '</div><h3>' + item.name + '</h3><div class="badges"><span class="badge">' + item.category + '</span><span class="badge">' + fmt(item.price) + ' €</span></div><div class="small muted">' + (item.toolInfo || '') + '</div></div>';
  }).join('') : '<div class="item">Aucun matériel</div>';

  const rentalWrap = document.getElementById("rentalList");
  if(rentalWrap){
    const rentals = all.filter(item => item.category === "Location" || Number(item.hours || 0) > 0);
    rentalWrap.innerHTML = rentals.length ? rentals.map(item => {
      const img = item.image ? '<img src="' + item.image + '" alt="' + item.name + '">' : '<span class="muted">Aucune image</span>';
      return '<div class="catalog-card"><div class="catalog-image">' + img + '</div><h3>' + item.name + '</h3><div class="badges"><span class="badge">Location</span><span class="badge">' + item.hours + ' h</span><span class="badge">' + fmt(item.price) + ' €</span></div><div class="small muted">' + (item.toolInfo || '') + '</div></div>';
    }).join('') : '<div class="item">Aucun matériel en location</div>';
  }
}

function setupAdminImagePicker(){
  const fileInput = document.getElementById("adminImageFile");
  const urlInput = document.getElementById("adminImage");
  const preview = document.getElementById("adminImagePreview");
  if(!fileInput || !urlInput || !preview) return;
  fileInput.onchange = function(){
    const file = fileInput.files && fileInput.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = function(e){
      urlInput.value = e.target.result;
      preview.innerHTML = '<img src="' + e.target.result + '" alt="aperçu" style="max-width:100%;max-height:180px;object-fit:contain;background:#fff;padding:8px;border-radius:10px">';
    };
    reader.readAsDataURL(file);
  };
}
function loginAdmin(){
  const user = document.getElementById("adminUser").value;
  const pass = document.getElementById("adminPass").value;
  if((user === "admin" && pass === "FranceSimulation25") || (user === "Routier87" && pass === "200187")){
    document.getElementById("adminLoginBox").classList.add("hidden");
    document.getElementById("adminPanelBox").classList.remove("hidden");
    renderAdminPanel();
  } else {
    alert("Identifiants incorrects");
  }
}
function addCustomStock(){
  const input = document.getElementById("newStockName");
  if(!input) return;
  const name = input.value.trim();
  if(!name) return alert("Entre un nom de stock");
  const list = read("fs_custom_stocks", []);
  if(!list.includes(name)) list.push(name);
  write("fs_custom_stocks", list);
  input.value = "";
  renderAdminPanel();
  alert("Nouveau stock ajouté");
}
function addCatalogItem(){
  const list = getCatalog();
  list.push({
    id: uid(),
    name: document.getElementById("adminName").value || "Matériel",
    category: document.getElementById("adminCategory").value,
    price: Number(document.getElementById("adminPrice").value || 0),
    hours: Number(String(document.getElementById("adminHours").value || 0).replace(",", ".")),
    toolInfo: document.getElementById("adminToolInfo").value || "",
    image: document.getElementById("adminImage").value || ""
  });
  saveCatalog(list);
  renderAdminPanel();
  alert("Matériel ajouté");
}
function deleteCatalogItem(id){
  saveCatalog(getCatalog().filter(x => x.id !== id));
  renderAdminPanel();
}
function deleteAdminRequest(id){
  saveRequests(getRequests().filter(x => x.id !== id));
  renderAdminPanel();
}
function renderAdminPanel(){
  const panel = document.getElementById("adminPanelBox");
  if(!panel || panel.classList.contains("hidden")) return;
  const stockWrap = document.getElementById("stockListAdmin");
  const catWrap = document.getElementById("adminCatalogList");
  const reqWrap = document.getElementById("adminRequestsList");
  const catSelect = document.getElementById("adminCategory");
  if(catSelect) catSelect.innerHTML = CATALOG_CATEGORIES.map(c => '<option value="' + c + '">' + c + '</option>').join('');
  if(stockWrap){
    const custom = read("fs_custom_stocks", []);
    stockWrap.innerHTML = '<div class="item"><strong>Stocks de base</strong><div class="muted">' + DEFAULT_STOCKS.join(", ") + '</div></div>' +
                          '<div class="item"><strong>Stocks ajoutés</strong><div class="muted">' + (custom.length ? custom.join(", ") : "Aucun stock personnalisé") + '</div></div>';
  }
  if(catWrap){
    const items = getCatalog().slice().reverse();
    catWrap.innerHTML = items.length ? items.map(item => '<div class="item"><strong>' + item.name + '</strong><div class="badges"><span class="badge">' + item.category + '</span><span class="badge">' + fmt(item.price) + ' €</span><span class="badge">' + item.hours + ' h</span></div><div class="small muted">' + (item.toolInfo || '') + '</div><div class="item-actions"><button class="btn-red" onclick="deleteCatalogItem(' + JSON.stringify(item.id) + ')">Supprimer</button></div></div>').join('') : '<div class="item">Aucun matériel</div>';
  }
  if(reqWrap){
    const reqs = getRequests().slice().reverse();
    reqWrap.innerHTML = reqs.length ? reqs.map(r => '<div class="item"><strong>' + r.title + '</strong><div class="badges"><span class="badge">' + r.farm + '</span><span class="badge">' + r.product + '</span><span class="badge">' + fmt(r.quantity) + ' ' + r.unit + '</span></div><div class="item-actions"><button class="btn-red" onclick="deleteAdminRequest(' + JSON.stringify(r.id) + ')">Supprimer la demande</button></div></div>').join('') : '<div class="item">Aucune demande</div>';
  }
  setupAdminImagePicker();
}

window.addEventListener("DOMContentLoaded", function(){
  initData();
  showNav();
  renderHome();
  renderFarmsPage();
  renderFarmPage();
  renderCatalog();
  rewardTypeChanged();
});
