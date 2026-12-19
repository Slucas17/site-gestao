const navButtons = document.querySelectorAll("[data-view]");
const views = document.querySelectorAll(".view");
const crumb = document.querySelector("#crumb");

const viewNames = {
  overview: "Visão geral",
  projects: "Projetos",
  leads: "Contactos",
  analytics: "Estatísticas",
  integrations: "Integrações",
  settings: "Configurações"
};

function showView(name) {
  views.forEach(view => view.classList.toggle("active-view", view.id === `view-${name}`));
  navButtons.forEach(button => button.classList.toggle("active", button.dataset.view === name));
  crumb.textContent = viewNames[name] || "Visão geral";
  document.querySelector("#sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showView(button.dataset.go)));

const dialog = document.querySelector("#projectDialog");
["addProjectTop", "addProject", "addProjectPage", "addProjectCard"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", () => dialog.showModal());
});
document.querySelector("#projectForm").addEventListener("submit", event => {
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const name = document.querySelector("#projectName").value.trim();
  const domain = document.querySelector("#projectDomain").value.trim() || "Domínio por configurar";
  const type = document.querySelector("#projectType").value;
  if (!name) return;
  const card = document.createElement("article");
  card.className = "project-card";
  card.innerHTML = `<div class="project-card-top"><div class="project-mark">${name.slice(0,1).toUpperCase()}.</div><span class="tag tag-pending">Por ligar</span></div><h3></h3><p></p><div class="project-domain"></div><div class="project-card-foot"><span>Contactos <b>0</b></span><span class="tag tag-pending">Sem integração</span></div>`;
  card.querySelector("h3").textContent = name;
  card.querySelector("p").textContent = type;
  card.querySelector(".project-domain").textContent = domain;
  document.querySelector("#projectCards").prepend(card);
  document.querySelector("#projectNavCount").textContent = document.querySelectorAll("#projectCards .project-card:not(.project-add)").length;
  document.querySelector("#metricProjects").textContent = document.querySelectorAll("#projectCards .project-card:not(.project-add)").length;
  document.querySelector("#projectForm").reset();
  dialog.close();
});
document.querySelector("#mobileMenu").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));

const sampleLeads = [
  {name:"Lucas", company:"minha empresa", email:"soniolucasads@gmail.com", service:"Estratégia de marketing", date:"19/12/2026", status:"Novo", project:"MARKETERIZZE"},
  {name:"Sonio Lucas", company:"svsdvs", email:"soniolucasads@gmail.com", service:"Estratégia de marketing", date:"19/12/2026", status:"Novo", project:"MARKETERIZZE"}
];
const leadSearch = document.querySelector("#leadSearch");
function renderSampleLeads() {
  const q = leadSearch.value.toLowerCase();
  const status = document.querySelector("#leadStatusFilter").value;
  const rows = sampleLeads.filter(x => [x.name,x.company,x.email].join(" ").toLowerCase().includes(q) && (!status || x.status === status));
  document.querySelector("#leadsTable").innerHTML = rows.length ? rows.map(x => `<tr><td><strong>${x.name}</strong><small>${x.company} · ${x.email}</small></td><td>${x.project}</td><td>${x.service}</td><td>${x.date}</td><td><span class="tag tag-new">${x.status}</span></td></tr>`).join("") : '<tr><td colspan="5" class="empty">Nenhum contacto encontrado.</td></tr>';
}
leadSearch.addEventListener("input", renderSampleLeads);
document.querySelector("#leadStatusFilter").addEventListener("change", renderSampleLeads);
document.querySelector("#exportLeads").addEventListener("click", () => {
  const csv = [["Nome","Empresa","E-mail","Projeto","Serviço","Data","Estado"], ...sampleLeads.map(x => [x.name,x.company,x.email,x.project,x.service,x.date,x.status])]
    .map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF"+csv], {type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download="marketerizze-contactos-demo.csv"; a.click(); URL.revokeObjectURL(url);
});
