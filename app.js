// GESTÃO — integração Supabase
// A chave publishable é própria para uso no navegador. Nunca colocar service_role aqui.
const SUPABASE_URL = "https://btjcxljqhuqlhupdnevb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vh-7iOZdnb7_25FG9GHiYQ_VeJixekE";

const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
let leads = [];
let realtimeChannel = null;

const $ = (selector) => document.querySelector(selector);
const loginScreen = $("#loginScreen");
const loginForm = $("#loginForm");
const loginMessage = $("#loginMessage");
const loginSubmit = $("#loginSubmit");
const leadSearch = $("#leadSearch");
const leadStatusFilter = $("#leadStatusFilter");
const leadProjectFilter = $("#leadProjectFilter");

const viewNames = {
  overview: "Visão geral", projects: "Projetos", leads: "Contactos",
  analytics: "Estatísticas", integrations: "Integrações", settings: "Configurações"
};

function showView(name) {
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active-view", view.id === `view-${name}`));
  document.querySelectorAll("[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === name));
  $("#crumb").textContent = viewNames[name] || "Visão geral";
  $("#sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showView(button.dataset.go)));
$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

function setConnection(message, connected = false) {
  const el = $("#connectionStatus");
  el.innerHTML = `<i></i> ${message}`;
  el.classList.toggle("connected", connected);
}
function showLogin(message = "") {
  loginScreen.hidden = false;
  $("#sidebar").hidden = true;
  $(".main").hidden = true;
  loginMessage.textContent = message;
}
function showApp() {
  loginScreen.hidden = true;
  $("#sidebar").hidden = false;
  $(".main").hidden = false;
}
async function signOut() {
  if (realtimeChannel) {
    await client.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  await client.auth.signOut();
  leads = [];
  showLogin("Sessão terminada.");
}
$("#logoutButton").addEventListener("click", signOut);
$("#sidebarLogout").addEventListener("click", signOut);

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.textContent = "";
  loginSubmit.disabled = true;
  loginSubmit.textContent = "A entrar...";
  const email = $("#loginEmail").value.trim();
  const password = $("#loginPassword").value;
  const { error } = await client.auth.signInWithPassword({ email, password });
  loginSubmit.disabled = false;
  loginSubmit.textContent = "Entrar";
  if (error) {
    loginMessage.textContent = "Não foi possível entrar. Confirma o e-mail e a palavra-passe.";
    return;
  }
  showApp();
  await loadLeads();
  subscribeToLeads();
});

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("pt-PT", {
    day:"2-digit", month:"2-digit", year:"numeric"
  }).format(date);
}
const LEAD_STATUSES = ["Novo", "Em contacto", "Proposta enviada", "Fechado", "Cancelado"];
function statusLabel(value) {
  if (!value) return "Novo";
  // Compatibilidade com registos antigos gravados em português do Brasil.
  if (value === "Em contato") return "Em contacto";
  if (value === "Perdido") return "Cancelado";
  return value;
}
function statusClass(value) {
  const normalized = statusLabel(value).toLowerCase();
  if (normalized === "novo") return "status-new";
  if (normalized === "em contacto") return "status-contact";
  if (normalized === "proposta enviada") return "status-proposal";
  if (normalized === "fechado") return "status-won";
  if (normalized === "cancelado") return "status-lost";
  return "status-new";
}
function visibleLeads() {
  const query = leadSearch.value.trim().toLocaleLowerCase("pt");
  const status = leadStatusFilter.value;
  const project = leadProjectFilter.value;
  return leads.filter(lead => {
    const searchable = [lead.nome, lead.empresa, lead.email, lead.telefone, lead.servico, lead.mensagem].join(" ").toLocaleLowerCase("pt");
    const matchesProject = !project || project === "MARKETERIZZE";
    return searchable.includes(query) && matchesProject && (!status || statusLabel(lead.estado) === status);
  });
}
function renderLeads() {
  const rows = visibleLeads();
  $("#leadsTable").innerHTML = rows.length ? rows.map(lead => `
    <tr>
      <td><strong>${safe(lead.nome || "Sem nome")}</strong><small>${safe(lead.empresa || "Sem empresa")}</small></td>
      <td>${lead.email ? `<a class="lead-contact-link" href="mailto:${safe(lead.email)}">${safe(lead.email)}</a>` : "—"}</td>
      <td>${lead.telefone ? `<a class="lead-contact-link" href="tel:${safe(lead.telefone)}">${safe(lead.telefone)}</a>` : "—"}</td>
      <td>MARKETERIZZE</td>
      <td>${safe(lead.servico || "—")}</td>
      <td>${formatDate(lead.created_at)}</td>
      <td><label class="status-select-wrap"><span class="sr-only">Estado de ${safe(lead.nome || "contacto")}</span><select class="lead-status-select ${statusClass(lead.estado)}" data-lead-id="${safe(lead.id)}" aria-label="Alterar estado de ${safe(lead.nome || "contacto")}">${LEAD_STATUSES.map(status => `<option value="${safe(status)}" ${statusLabel(lead.estado) === status ? "selected" : ""}>${safe(status)}</option>`).join("")}</select></label></td>
    </tr>`).join("") : '<tr><td colspan="7" class="empty">Nenhum contacto encontrado.</td></tr>';

  const countStatus = (status) => leads.filter(item => statusLabel(item.estado) === status).length;
  const newCount = countStatus("Novo");
  $("#leadInContactPage").textContent = countStatus("Em contacto");
  $("#leadClosedPage").textContent = countStatus("Fechado");
  $("#leadNavCount").textContent = leads.length;
  $("#metricLeads").textContent = leads.length;
  $("#metricNew").textContent = newCount;
  $("#leadTotalPage").textContent = leads.length;
  $("#leadNewPage").textContent = newCount;
  $("#projectLeadCount").textContent = leads.length;
  const recent = [...leads].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0,3);
  $("#recentLeads").innerHTML = recent.length ? recent.map(lead => `
    <div class="lead-mini"><div class="lead-avatar">${safe((lead.nome || "?").trim().charAt(0).toUpperCase())}</div>
    <div class="lead-mini-info"><strong>${safe(lead.nome || "Sem nome")}</strong><small>MARKETERIZZE · ${safe(lead.servico || "Pedido de contacto")}</small></div>
    <span class="tag tag-new">${safe(statusLabel(lead.estado))}</span></div>`).join("") : '<p class="data-message">Ainda não existem contactos.</p>';
}
async function loadLeads() {
  setConnection("A sincronizar...");
  const { data, error } = await client
    .from("leads")
    .select("id, created_at, nome, empresa, email, telefone, servico, mensagem, estado")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Erro ao consultar leads:", error);
    $("#leadsTable").innerHTML = '<tr><td colspan="7" class="empty">Não foi possível carregar os contactos. Verifica as permissões de leitura (RLS) da tua conta.</td></tr>';
    setConnection("Erro na ligação");
    $("#leadsNote").textContent = "A conta autenticada precisa de permissão SELECT na tabela public.leads.";
    return;
  }
  leads = data || [];
  renderLeads();
  setConnection("Supabase ligado", true);
  const supabaseCard = document.querySelector(".integration-card .supa")?.parentElement;
  if (supabaseCard) {
    const badge = supabaseCard.querySelector(".tag");
    if (badge) { badge.textContent = "Ligado"; badge.className = "tag tag-active"; }
  }
  $("#leadsNote").textContent = "Dados reais sincronizados com o Supabase.";
}
function subscribeToLeads() {
  if (realtimeChannel) client.removeChannel(realtimeChannel);
  realtimeChannel = client.channel("gestao-leads-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => loadLeads())
    .subscribe((status) => {
      if (status === "SUBSCRIBED") setConnection("Supabase ligado · tempo real", true);
    });
}
leadSearch.addEventListener("input", renderLeads);
leadStatusFilter.addEventListener("change", renderLeads);
leadProjectFilter.addEventListener("change", renderLeads);
// Atualiza o estado do contacto no Supabase (a sessão autenticada e a política RLS
// da tabela public.leads controlam quem pode executar esta alteração).
$("#leadsTable").addEventListener("change", async (event) => {
  const select = event.target.closest(".lead-status-select");
  if (!select) return;
  const leadId = select.dataset.leadId;
  const newStatus = select.value;
  const previous = leads.find(item => String(item.id) === String(leadId));
  if (!previous) return;
  const previousStatus = statusLabel(previous.estado);
  select.disabled = true;
  select.classList.add("is-saving");
  $("#leadsNote").textContent = "A guardar alteração…";

  const { data, error } = await client
    .from("leads")
    .update({ estado: newStatus })
    .eq("id", leadId)
    .select("id, estado")
    .maybeSingle();

  select.disabled = false;
  select.classList.remove("is-saving");

  if (error || !data) {
    console.error("Erro ao atualizar estado do contacto:", error);
    select.value = previousStatus;
    $("#leadsNote").textContent = error
      ? "Não foi possível guardar. Verifica a política UPDATE (RLS) da tabela public.leads."
      : "Nenhum registo foi atualizado. Confirma as permissões da tua conta.";
    return;
  }

  previous.estado = data.estado;
  renderLeads();
  $("#leadsNote").textContent = `Estado atualizado para “${statusLabel(data.estado)}”.`;
});

$("#exportLeads").addEventListener("click", () => {
  const csvRows = [
    ["Nome","Empresa","E-mail","Telefone","Projeto","Serviço","Mensagem","Data","Estado"],
    ...visibleLeads().map(item => [item.nome, item.empresa, item.email, item.telefone, "MARKETERIZZE", item.servico, item.mensagem, formatDate(item.created_at), statusLabel(item.estado)])
  ];
  const csv = csvRows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "gestao-contactos-marketerizze.csv"; a.click();
  URL.revokeObjectURL(url);
});

// Mantém a funcionalidade visual de adicionar projetos (ainda não guarda na base de dados).
const dialog = $("#projectDialog");
["addProjectTop", "addProject", "addProjectPage", "addProjectCard"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", () => dialog.showModal());
});
$("#projectForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const name = $("#projectName").value.trim();
  const domain = $("#projectDomain").value.trim() || "Domínio por configurar";
  const type = $("#projectType").value;
  if (!name) return;
  const card = document.createElement("article");
  card.className = "project-card";
  card.innerHTML = `<div class="project-card-top"><div class="project-mark">${safe(name.slice(0,1).toUpperCase())}.</div><span class="tag tag-pending">Por ligar</span></div><h3>${safe(name)}</h3><p>${safe(type)}</p><div class="project-domain">${safe(domain)}</div><div class="project-card-foot"><span>Contactos <b>0</b></span><span class="tag tag-pending">Sem integração</span></div>`;
  $("#projectCards").prepend(card);
  $("#projectNavCount").textContent = document.querySelectorAll("#projectCards .project-card:not(.project-add)").length;
  $("#metricProjects").textContent = document.querySelectorAll("#projectCards .project-card:not(.project-add)").length;
  $("#projectForm").reset(); dialog.close();
});

(async function init() {
  const { data: { session } } = await client.auth.getSession();
  if (session) {
    showApp();
    await loadLeads();
    subscribeToLeads();
  } else {
    showLogin();
  }
  client.auth.onAuthStateChange(async (event, session) => {
    if (event === "SIGNED_OUT" || !session) showLogin();
  });
})();
