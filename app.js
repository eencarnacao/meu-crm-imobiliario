// Preencha as duas constantes depois de criar o projeto no Supabase.
const SUPABASE_URL = "https://yclqhrgnfkjmaoqxewiw.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ZSOiaZLjux_JmK5FWOFesw_qzWDWn-C";
const configured = SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.startsWith("sb_publishable_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let leads = [], tasks = [], currentPage = "dashboard";
let todayBatch = 0;
const $ = id => document.getElementById(id);
const today = () => new Date().toLocaleDateString("en-CA");
const fmt = d => d ? new Date(d + "T12:00:00").toLocaleDateString("pt-BR") : "—";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg) { $("toast").textContent = msg; $("toast").classList.remove("hidden"); setTimeout(() => $("toast").classList.add("hidden"), 3000) }
function phoneDigits(p) { return String(p || "").replace(/\D/g, "").replace(/^0+/, "") }
function wa(p) { let n = phoneDigits(p); if (n && !n.startsWith("55")) n = "55" + n; return n ? "https://wa.me/" + n : "#" }
function showPage(page) {
  currentPage = page;

  document.querySelectorAll(".page").forEach(x => {
    x.classList.add("hidden");
  });

  $(page).classList.remove("hidden");

  document.querySelectorAll(".nav").forEach(x => {
    x.classList.toggle("active", x.dataset.page === page);
  });

  $("pageTitle").textContent = ({
    dashboard: "Visão geral",
    today: "Quem chamar hoje",
    leads: "Minha carteira",
    funnel: "Funil de vendas",
    agenda: "Agenda"
  })[page];
}

document.querySelectorAll(".nav").forEach(b => {
  b.onclick = () => showPage(b.dataset.page);
});

document.querySelectorAll("[data-goto]").forEach(b => {
  b.onclick = () => showPage(b.dataset.goto);
});


function leadById(id) {
  return leads.find(l => l.id === id);
}

function pending() {
  return tasks.filter(t => t.status === "Pendente");
}

function taskCard(t) {
  const lead = leadById(t.lead_id);
  const name = lead ? lead.name : "Cliente";

  return `
    <article class="task-item">
      <div>
        <strong>${esc(name)}</strong>
        <p>${esc(t.title || "Retorno")}</p>
        <small>${fmt(t.due_date)} ${t.due_time ? "às " + esc(t.due_time) : ""}</small>
      </div>
      ${t.status === "Pendente"
        ? `<button class="secondary" onclick="completeTask('${t.id}')">Concluir</button>`
        : `<small>Concluída</small>`}
    </article>
  `;
}

function renderLeads() {
  const q = $("search").value.toLowerCase().trim();

  const filtered = leads.filter(l =>
    [l.name, l.phone, l.project, l.stage]
      .some(v => String(v || "").toLowerCase().includes(q))
  );

  $("leadRows").innerHTML = filtered.map(l => `
    <tr>
      <td>${esc(l.name)}</td>
      <td>${esc(l.phone)}</td>
      <td>${esc(l.project || "—")}</td>
      <td>${esc(l.stage)}</td>
      <td>${fmt(l.next_contact)}</td>
      <td>
        <button onclick="editLead('${l.id}')">Editar</button>
        <button onclick="contactLead('${l.id}')">Contato</button>
        <button onclick="openWA('${esc(l.phone)}')">WhatsApp</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6">Nenhum lead encontrado.</td></tr>`;
}
function eligibleTodayLeads() {
  return leads.filter(l =>
    (l.status || "Ativo") === "Ativo" &&
    !["Venda realizada", "Perdido"].includes(l.stage)
  );
}

function renderTodayLeads() {
  const list = eligibleTodayLeads();
  const container = $("todayLeads");
  const count = $("todayLeadCount");
  const button = $("nextTodayLeads");

  if (!list.length) {
    container.innerHTML = "<p>Nenhum lead disponível para contato.</p>";
    count.textContent = "Nenhum lead disponível";
    button.disabled = true;
    return;
  }

  const totalBatches = Math.ceil(list.length / 30);

  todayBatch = todayBatch % totalBatches;

  const start = todayBatch * 30;
  const batch = list.slice(start, start + 30);

  count.textContent =
    `Exibindo ${start + 1}–${start + batch.length} de ${list.length} leads`;

  container.innerHTML = batch.map(l => `
    <article class="task-item">
      <div>
        <strong>${esc(l.name)}</strong>
        <p>${esc(l.phone || "Sem telefone")} · ${esc(l.project || "Sem empreendimento")}</p>
        <small>${esc(l.stage || "Novo")} · Prioridade ${esc(l.priority || "Média")}</small>
      </div>

      <div class="actions">
        <button class="secondary" onclick="contactLead('${l.id}')">
          Registrar contato
        </button>
        <button onclick="openWA('${esc(l.phone || "")}')">
          WhatsApp
        </button>
      </div>
    </article>
  `).join("");

  button.disabled = false;
}
function render() {
  function renderFunnel() {
  const stages = [
    "Novo",
    "Primeiro contato",
    "Em atendimento",
    "Qualificado",
    "Análise de crédito",
    "Visita",
    "Proposta",
    "Venda realizada"
  ];

  const total = leads.length;
  const sales = leads.filter(l => l.stage === "Venda realizada").length;
  const rate = total ? ((sales / total) * 100).toFixed(1) : 0;

  $("funnelTotal").textContent = total;
  $("funnelSales").textContent = sales;
  $("funnelRate").textContent = rate + "%";

  $("funnelStages").innerHTML = stages.map((stage, index) => {
    const count = leads.filter(l => l.stage === stage).length;
    const width = 100 - (index * 9);

    return `
      <div class="funnel-stage" style="width:${width}%">
        <div class="funnel-stage-info">
          <strong>${esc(stage.toUpperCase())}</strong>
          <small>${total ? ((count / total) * 100).toFixed(1) : 0}% da carteira</small>
        </div>
        <div class="funnel-stage-count">${count}</div>
      </div>
    `;
  }).join("");
}
  const p = pending();
  const date = today();

  $("totalLeads").textContent = leads.length;
  $("dueToday").textContent = p.filter(t => t.due_date === date).length;
  $("overdue").textContent = p.filter(t => t.due_date < date).length;
  $("noNext").textContent = leads.filter(l => !l.next_contact).length;
  $("todayDate").textContent = fmt(date);

  const ordered = [...p].sort((a, b) =>
    a.due_date.localeCompare(b.due_date)
  );

  $("dashboardTasks").innerHTML =
    ordered.slice(0, 5).map(taskCard).join("") ||
    "<p>Nenhum retorno pendente.</p>";

 $("todayTasks").innerHTML =
  ordered.filter(t => t.due_date <= date).map(taskCard).join("") ||
  "<p>Nenhum contato programado para hoje.</p>";
renderTodayLeads();
renderFunnel();
  $("agendaTasks").innerHTML =
    [...tasks].sort((a, b) =>
      a.due_date.localeCompare(b.due_date)
    ).map(taskCard).join("") ||
    "<p>Nenhuma tarefa cadastrada.</p>";
}

async function refresh() {
  if (!db) return;

  const [lr, tr] = await Promise.all([
    db.from("leads").select("*").order("created_at", { ascending: false }),
    db.from("tasks").select("*").order("due_date", { ascending: true })
  ]);

  if (lr.error || tr.error) {
    toast("Erro ao carregar dados do CRM.");
    console.error(lr.error || tr.error);
    return;
  }

  leads = lr.data || [];
  tasks = tr.data || [];

  render();
  renderLeads();
}

async function enter(session) {
  if (!session) return;

  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("userEmail").textContent = session.user.email || "";

  await refresh();
}

async function start() {
  if (!db) {
    $("authMsg").textContent = "Verifique a conexão com o Supabase.";
    return;
  }

  const { data, error } = await db.auth.getSession();

  if (error) {
    $("authMsg").textContent = error.message;
    return;
  }

  if (data.session) await enter(data.session);
}

async function auth(action) {
  if (!db) {
    $("authMsg").textContent = "Verifique a conexão com o Supabase.";
    return;
  }

  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    $("authMsg").textContent = "Informe e-mail e senha.";
    return;
  }

  const res = action === "in"
    ? await db.auth.signInWithPassword({ email, password })
    : await db.auth.signUp({ email, password });

  if (res.error) {
    $("authMsg").textContent = res.error.message;
    return;
  }

  if (action === "in") {
    await enter(res.data.session);
  } else {
    $("authMsg").textContent = "Cadastro enviado. Verifique seu e-mail.";
  }
}

$("signIn").onclick = () => auth("in");
$("signUp").onclick = () => auth("up");

$("signOut").onclick = async () => {
  await db.auth.signOut();
  location.reload();
};

function openWA(p) {
  if (!phoneDigits(p)) {
    toast("Cadastre um telefone válido primeiro.");
    return;
  }
  window.open(wa(p), "_blank", "noopener");
}
$("search").oninput = renderLeads;
$("nextTodayLeads").onclick = () => {
  const totalBatches = Math.ceil(eligibleTodayLeads().length / 30);

  if (!totalBatches) return;

  todayBatch = (todayBatch + 1) % totalBatches;

  renderTodayLeads();
};
function modal(id, on) { $(id).classList.toggle("hidden", !on) }
function resetLead() { $("leadForm").reset(); $("leadId").value = ""; $("modalTitle").textContent = "Novo lead" }
$("newLead").onclick = () => { resetLead(); modal("leadModal", true) };
$("closeModal").onclick = $("cancelLead").onclick = () => modal("leadModal", false);
function editLead(id) { const l = leadById(id); if (!l) return; resetLead(); $("modalTitle").textContent = "Editar lead"; $("leadId").value = l.id; $("leadName").value = l.name || ""; $("leadPhone").value = l.phone || ""; $("leadEmail").value = l.email || ""; $("leadSource").value = l.source || ""; $("leadProject").value = l.project || ""; $("leadIncome").value = l.income || ""; $("leadStage").value = l.stage || "Novo"; $("leadPriority").value = l.priority || "Média"; $("nextDate").value = l.next_contact || ""; $("leadNotes").value = l.notes || ""; modal("leadModal", true) }
$("leadForm").onsubmit = async e => { e.preventDefault(); const id = $("leadId").value; const row = { name: $("leadName").value.trim(), phone: phoneDigits($("leadPhone").value), email: $("leadEmail").value.trim() || null, source: $("leadSource").value || null, project: $("leadProject").value.trim() || null, income: Number($("leadIncome").value) || null, stage: $("leadStage").value, priority: $("leadPriority").value, next_contact: $("nextDate").value || null, notes: $("leadNotes").value.trim() || null }; const res = id ? await db.from("leads").update(row).eq("id", id) : await db.from("leads").insert(row); if (res.error) { toast(res.error.message); return } modal("leadModal", false); toast("Lead salvo."); await refresh() };
function contactLead(id) { const l = leadById(id); if (!l) return; $("taskLeadId").value = id; $("taskLeadName").textContent = l.name; $("taskSummary").value = ""; $("taskDate").value = ""; $("taskTime").value = ""; modal("taskModal", true) }
$("closeTask").onclick = $("cancelTask").onclick = () => modal("taskModal", false);
$("taskForm").onsubmit = async e => { e.preventDefault(); const id = $("taskLeadId").value; const summary = $("taskSummary").value.trim(); if (summary) { const ar = await db.from("activities").insert({ lead_id: id, summary, channel: "WhatsApp" }); if (ar.error) { toast(ar.error.message); return } } const dt = $("taskDate").value; if (dt) { const tr = await db.from("tasks").insert({ lead_id: id, title: "Retorno após contato", due_date: dt, due_time: $("taskTime").value || null, status: "Pendente", priority: "Média" }); if (tr.error) { toast(tr.error.message); return } await db.from("leads").update({ next_contact: dt, last_contact: today() }).eq("id", id) } else { await db.from("leads").update({ last_contact: today() }).eq("id", id) } modal("taskModal", false); toast("Atendimento registrado."); await refresh() };
async function completeTask(id) { const res = await db.from("tasks").update({ status: "Concluída" }).eq("id", id); if (res.error) { toast(res.error.message); return } toast("Retorno concluído."); await refresh() }

$("importFile").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
  
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const rows = XLSX.utils.sheet_to_json(
        wb.Sheets[wb.SheetNames[0]],
        { defval: "" }
      );
  
      if (!rows.length) {
        toast("A planilha não possui registros.");
        return;
      }
  
      const keys = Object.keys(rows[0]);
      const find = (...names) =>
        keys.find(k => names.includes(k.toLowerCase().trim()));
  
      const name = find("nome", "nome completo", "cliente");
      const phone = find("telefone", "celular", "whatsapp", "fone");
      const emailKey = find("e-mail", "email");
      const sourceKey = find("origem");
      const projectKey = find("empreendimento", "interesse");
  
      if (!name || !phone) {
        toast("A planilha precisa ter colunas Nome e Telefone/WhatsApp.");
        return;
      }
  
      const normalizePhone = value => {
        let digits = String(value || "").replace(/\D/g, "").replace(/^0+/, "");
        if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
          digits = digits.slice(2);
        }
        return digits;
      };
  
      const seen = new Set();
      const payload = [];
      let invalid = 0;
      let repeatedInFile = 0;
  
      for (const r of rows) {
        if (!r[name] || !r[phone]) {
          invalid++;
          continue;
        }
  
        const normalized = normalizePhone(r[phone]);
  
        if (normalized.length < 10) {
          invalid++;
          continue;
        }
  
        if (seen.has(normalized)) {
          repeatedInFile++;
          continue;
        }
  
        seen.add(normalized);
  
        payload.push({
          name: String(r[name]).trim(),
          phone: phoneDigits(r[phone]),
          email: emailKey ? String(r[emailKey]).trim() || null : null,
          source: sourceKey ? String(r[sourceKey]).trim() || null : null,
          project: projectKey ? String(r[projectKey]).trim() || null : null,
          stage: "Novo",
          priority: "Média"
        });
      }
  
      if (!payload.length) {
        toast("Nenhum lead válido encontrado.");
        return;
      }
  
      const existingPhones = new Set();
      const pageSize = 1000;
      let from = 0;
  
      while (true) {
        const res = await db
          .from("leads")
          .select("phone")
          .range(from, from + pageSize - 1);
  
        if (res.error) {
          toast("Erro ao consultar leads: " + res.error.message);
          return;
        }
  
        for (const lead of res.data) {
          existingPhones.add(normalizePhone(lead.phone));
        }
  
        if (res.data.length < pageSize) break;
        from += pageSize;
      }
  
      const uniqueLeads = [];
const phonesInSheet = new Set();

for (const lead of payload) {
  const phone = normalizePhone(lead.phone);

  if (!phone) continue;
  if (existingPhones.has(phone)) continue;
  if (phonesInSheet.has(phone)) continue;

  phonesInSheet.add(phone);
  uniqueLeads.push(lead);
}

const ignoredExisting = payload.length - uniqueLeads.length;

if (!uniqueLeads.length) {
  toast("Nenhum lead novo encontrado. Importação cancelada.");
  return;
}

const message =
  `Encontrados ${uniqueLeads.length} leads novos.\n` +
  `${ignoredExisting} contatos já existentes ou repetidos foram ignorados.\n` +
  `${invalid} linhas inválidas ou sem telefone.\n\n` +
  `Deseja importar somente os novos leads?`;

if (!confirm(message)) return;

for (let i = 0; i < uniqueLeads.length; i += 200) {
  const res = await db
    .from("leads")
    .insert(uniqueLeads.slice(i, i + 200));

  if (res.error) {
    toast("Erro na importação: " + res.error.message);
    return;
  }
}
  
     toast(
  `${uniqueLeads.length} novos leads importados! ` +
  `${ignoredExisting} duplicados ignorados.`
);
  
      await refresh();
  
    } catch (err) {
      toast("Não foi possível ler o arquivo: " + err.message);
    } finally {
      e.target.value = "";
    }
  };
  
start();