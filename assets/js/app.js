(function () {
  'use strict';

  const HOF = (window.HOF = window.HOF || {});
  const API_URL = 'api.php';

  HOF.STAGES = [
    { id: 'novo', label: 'Novo Lead', badge: 'info' },
    { id: 'conversa', label: 'Em Conversa', badge: 'accent' },
    { id: 'avaliacao', label: 'Avaliação Agendada', badge: 'rose' },
    { id: 'orcamento', label: 'Orçamento Enviado', badge: 'warn' },
    { id: 'fechado', label: 'Fechado', badge: 'ok' },
    { id: 'perdido', label: 'Perdido', badge: 'muted' }
  ];

  HOF.PAY_METHODS = [
    { id: 'pix', label: 'Pix' },
    { id: 'credito', label: 'Cartão de Crédito' },
    { id: 'debito', label: 'Cartão de Débito' },
    { id: 'dinheiro', label: 'Dinheiro' },
    { id: 'boleto', label: 'Boleto / Transf.' },
    { id: 'misto', label: 'Misto' }
  ];

  HOF.ICONS = {
    today: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3 6 6 1-4.5 4.2 1.2 6.3L12 16.4 6.3 19.5l1.2-6.3L3 9l6-1 3-6z"/></svg>',
    funnel: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
    patients: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    agenda: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    finance: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    inventory: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    whatsapp: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    download: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
  };

  const state = (HOF.state = {
    loading: true,
    user: null,
    crm: null,
    admins: [],
    view: 'today', // today | funnel | patients | agenda | inventory | finance | settings
    reminderFilter: 'all', // all | postOp | review | maintenance | followup
    funnelMode: 'kanban',
    leadSearch: '',
    leadStageFilter: 'all',
    patientSearch: '',
    patientFilter: 'all', // all | reactivation | review | pending | birthday
    agendaMode: 'week', // week | list
    agendaBaseDate: '',
    gcalEvents: [],
    gcalLoading: false,
    financeMonth: '',
    financeScope: 'month',
    financeTab: 'overview',
    invFilter: 'all',
    invCatFilter: 'all',
    invSearch: '',
    inventoryItemModal: null,
    inventoryMoveModal: null,
    expenseScopeFilter: 'all',
    expenseStatusFilter: 'all',
    expenseCategoryFilter: 'all',
    expenseSearch: '',
    expenseModal: null,
    leadModal: null,
    patientModal: null,
    patientTab: 'dados',
    comparePhotoA: '',
    comparePhotoB: '',
    sessionModal: null,
    quoteModal: null,
    appointmentModal: null,
    adminModal: null,
    procsDraft: null,
    dragLeadId: null,
    loginIdentDraft: ''
  });

  const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtMoney = (HOF.fmtMoney = (n) => brlFmt.format(Number(n) || 0));

  const esc = (HOF.esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;'));

  const todayIso = (HOF.todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  state.agendaBaseDate = todayIso();
  state.financeMonth = todayIso().slice(0, 7);

  const addDaysIso = (HOF.addDaysIso = (baseIso, days) => {
    if (!days || Number(days) === 0) return baseIso || todayIso();
    const [y, m, d] = (baseIso || todayIso()).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + Number(days));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  });

  const diffDaysFromToday = (HOF.diffDaysFromToday = (isoDate) => {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    const [y, m, d] = isoDate.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  });

  const fmtDateBr = (HOF.fmtDateBr = (isoDate) => {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  });

  const fmtDateTimeBr = (HOF.fmtDateTimeBr = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  });

  const normalizePhoneDigits = (HOF.normalizePhoneDigits = (raw) => {
    let d = String(raw ?? '').replace(/\D+/g, '');
    if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
    return d;
  });

  const formatPhone = (HOF.formatPhone = (raw) => {
    const d = normalizePhoneDigits(raw);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return raw || '';
  });

  function maskPhoneInput(el) {
    if (!el) return;
    el.addEventListener('input', () => {
      const d = normalizePhoneDigits(el.value).slice(0, 11);
      if (d.length > 7) el.value = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
      else if (d.length > 2) el.value = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      else el.value = d;
    });
  }

  HOF.buildPublicUrl = function (relPath) {
    const base = window.location.href.split('?')[0].replace(/\/[^/]*$/, '');
    return `${base}/${relPath}`;
  };

  HOF.buildWaUrl = function (phone, templateKey, vars = {}) {
    const digits = normalizePhoneDigits(phone);
    if (!digits) return '#';
    const tpl = state.crm?.settings?.templates?.[templateKey] || '';
    const allVars = Object.assign({ clinica: state.crm?.settings?.brandName || 'Dra. Israely Borges' }, vars);
    let msg = tpl;
    Object.keys(allVars).forEach((k) => {
      msg = msg.split(`{${k}}`).join(String(allVars[k] ?? ''));
    });
    return `https://wa.me/55${digits}?text=${encodeURIComponent(msg)}`;
  };

  HOF.buildGcalWebLink = function (appt) {
    const [y, m, d] = (appt.date || todayIso()).split('-').map(Number);
    const [hh, mm] = (appt.startTime || '09:00').split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0);
    const end = new Date(start.getTime() + (Number(appt.durationMin) || 60) * 60000);
    const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const title = (appt.procedureName ? `${appt.procedureName} — ` : '') + (appt.patientName || 'Atendimento');
    const details = [appt.phone ? `WhatsApp: ${formatPhone(appt.phone)}` : '', appt.notes || ''].filter(Boolean).join('\n');
    const loc = state.crm?.settings?.clinicAddress || '';
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(loc)}`;
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }
  HOF.showToast = showToast;

  async function api(action, body = null, query = null) {
    const opts = body !== null
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { method: 'GET' };
    let url = `${API_URL}?action=${encodeURIComponent(action)}`;
    if (query && typeof query === 'object') {
      Object.keys(query).forEach((k) => {
        if (query[k] !== undefined && query[k] !== null && query[k] !== '') {
          url += `&${encodeURIComponent(k)}=${encodeURIComponent(String(query[k]))}`;
        }
      });
    }
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || 'Erro na requisição.');
    }
    return data;
  }
  HOF.api = api;

  const getProcedures = (HOF.getProcedures = () => state.crm?.settings?.procedures || []);
  const getProcedureById = (HOF.getProcedureById = (id) => {
    const procs = getProcedures();
    return procs.find((p) => p.id === id) || procs[0] || { id: 'proc_toxina', name: 'Toxina Botulínica', price: 1400, materialCost: 380, reviewDays: 15, maintenanceDays: 120, durationMin: 45 };
  });
  const getStageObj = (id) => HOF.STAGES.find((s) => s.id === id) || HOF.STAGES[0];
  const getPatientById = (id) => (state.crm?.patients || []).find((p) => p.id === id);
  HOF.getPatientSessions = (pid) => (state.crm?.sessions || []).filter((s) => s.patientId === pid);
  HOF.getPatientPhotos = (pid) => (state.crm?.photos || []).filter((ph) => ph.patientId === pid);
  HOF.getPatientQuotes = (pid) => (state.crm?.quotes || []).filter((q) => q.patientId === pid);

  function initials(name) {
    const parts = String(name || 'I').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'IB';
  }

  function compressImageToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Erro ao ler a imagem.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Arquivo não é uma imagem válida.'));
        img.onload = () => {
          const maxDim = 1600;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadCsv(filename, rows) {
    const sanitizeCell = (v) => {
      let s = String(v ?? '').replace(/\r?\n/g, ' ');
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const csv = '\uFEFF' + rows.map((r) => r.map(sanitizeCell).join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  HOF.downloadCsv = downloadCsv;

  // --- Reminder Engine ---
  function getReminderQueue() {
    const cfg = state.crm?.settings?.reminderConfig || {};
    const revAdv = Number(cfg.reviewAdvanceDays ?? 3);
    const reactAdv = Number(cfg.reactivationAdvanceDays ?? 15);
    const today = todayIso();
    const queue = [];

    (state.crm?.sessions || []).forEach((s) => {
      const p = getPatientById(s.patientId);
      if (!p) return;
      const mainProc = (s.items || []).map((i) => i.procedureName).join(', ');
      const firstName = (p.name || '').split(' ')[0];

      if (s.postOpDate && !s.postOpSentAt) {
        const diff = diffDaysFromToday(s.postOpDate);
        if (diff !== null && diff <= 0) {
          queue.push({
            kind: 'postOp', kindLabel: 'Pós-Procedimento', badge: 'rose',
            id: s.id, patient: p, date: s.postOpDate, diff,
            sub: `${mainProc} · Feito em ${fmtDateBr(s.date)}`,
            waUrl: HOF.buildWaUrl(p.phone, 'postOpCheck', { nome: firstName, procedimento: mainProc, data: fmtDateBr(s.date) })
          });
        }
      }
      if (s.reviewDate && !s.reviewSentAt) {
        const diff = diffDaysFromToday(s.reviewDate);
        if (diff !== null && diff <= revAdv) {
          queue.push({
            kind: 'review', kindLabel: 'Retorno / Revisão', badge: 'warn',
            id: s.id, patient: p, date: s.reviewDate, diff,
            sub: `${mainProc} · Prevista para ${fmtDateBr(s.reviewDate)}`,
            waUrl: HOF.buildWaUrl(p.phone, 'reviewReminder', { nome: firstName, procedimento: mainProc, retorno: fmtDateBr(s.reviewDate) })
          });
        }
      }
      if (s.maintenanceDate && !s.maintenanceSentAt) {
        const diff = diffDaysFromToday(s.maintenanceDate);
        if (diff !== null && diff <= reactAdv) {
          queue.push({
            kind: 'maintenance', kindLabel: 'Reativação / Manutenção', badge: 'accent',
            id: s.id, patient: p, date: s.maintenanceDate, diff,
            sub: `${mainProc} · Manutenção em ${fmtDateBr(s.maintenanceDate)}`,
            waUrl: HOF.buildWaUrl(p.phone, 'reactivationReminder', { nome: firstName, procedimento: mainProc, retorno: fmtDateBr(s.maintenanceDate) })
          });
        }
      }
    });

    (state.crm?.leads || []).forEach((l) => {
      if (!['fechado', 'perdido'].includes(l.stage) && l.nextFollowUp && l.nextFollowUp <= today) {
        const diff = diffDaysFromToday(l.nextFollowUp) ?? 0;
        queue.push({
          kind: 'followup', kindLabel: 'Follow-up Lead', badge: 'info',
          id: l.id, lead: l, date: l.nextFollowUp, diff,
          sub: `${l.procedureName || 'Avaliação'} · ${getStageObj(l.stage).label}`,
          waUrl: HOF.buildWaUrl(l.phone, 'leadFollowup', { nome: (l.name || '').split(' ')[0], procedimento: l.procedureName || 'harmonização' })
        });
      }
    });

    return queue.sort((a, b) => a.diff - b.diff);
  }

  function isPatientInReactivation(patientId) {
    const reactAdv = Number(state.crm?.settings?.reminderConfig?.reactivationAdvanceDays ?? 15);
    return HOF.getPatientSessions(patientId).some((s) => {
      if (!s.maintenanceDate || s.maintenanceSentAt) return false;
      const d = diffDaysFromToday(s.maintenanceDate);
      return d !== null && d <= reactAdv;
    });
  }

  function isPatientBirthdayMonth(p) {
    if (!p.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(p.birthDate)) return false;
    return p.birthDate.slice(5, 7) === todayIso().slice(5, 7);
  }

  // --- Views ---
  function renderLogin(errorMsg = '') {
    return `
      <div class="login-page">
        <div class="login-card">
          <img src="assets/img/logo.svg" alt="Dra. Israely Borges" class="login-logo">
          <div class="login-eyebrow">Acesso Restrito · Clínica HOF</div>
          <h1 class="login-title">Prontuário & CRM</h1>
          <p class="login-sub">Entre com seu usuário ou WhatsApp cadastrado.</p>
          ${errorMsg ? `<div class="form-error" role="alert">${esc(errorMsg)}</div>` : ''}
          <form id="loginForm">
            <div class="form-group">
              <label for="loginIdent">Usuário ou WhatsApp</label>
              <input class="form-input" id="loginIdent" autocomplete="username" required placeholder="Ex: israely ou (66) 99999-9999" value="${esc(state.loginIdentDraft)}">
            </div>
            <div class="form-group">
              <label for="loginPass">Senha</label>
              <input class="form-input" id="loginPass" type="password" autocomplete="current-password" required placeholder="Sua senha">
            </div>
            <button type="submit" class="btn-primary full" id="loginBtn">Entrar no Sistema</button>
          </form>
        </div>
      </div>
    `;
  }

  function renderSidebar() {
    const qCount = getReminderQueue().length;
    const openLeads = (state.crm?.leads || []).filter((l) => !['fechado', 'perdido'].includes(l.stage)).length;
    const patCount = (state.crm?.patients || []).length;
    const todayAppts = (state.crm?.appointments || []).filter((a) => a.date === todayIso() && a.status !== 'cancelado').length;
    const invAlertCount = HOF.getInventoryAlerts ? HOF.getInventoryAlerts().length : 0;
    const dueBillsCount = HOF.getUpcomingBills ? HOF.getUpcomingBills().filter((b) => b.diff === null || b.diff <= 7).length : 0;

    const items = [
      { id: 'today', label: 'Hoje', icon: HOF.ICONS.today, badge: qCount ? String(qCount) : '', warn: qCount > 0 },
      { id: 'funnel', label: 'Funil (Leads)', icon: HOF.ICONS.funnel, badge: openLeads ? String(openLeads) : '' },
      { id: 'patients', label: 'Pacientes', icon: HOF.ICONS.patients, badge: patCount ? String(patCount) : '' },
      { id: 'agenda', label: 'Agenda', icon: HOF.ICONS.agenda, badge: todayAppts ? String(todayAppts) : '' },
      { id: 'inventory', label: 'Estoque', icon: HOF.ICONS.inventory, badge: invAlertCount ? String(invAlertCount) : '', warn: invAlertCount > 0 },
      { id: 'finance', label: 'Financeiro', icon: HOF.ICONS.finance, badge: dueBillsCount ? String(dueBillsCount) : '', warn: dueBillsCount > 0 },
      { id: 'settings', label: 'Configurações', icon: HOF.ICONS.settings, badge: '' }
    ];

    return `
      <aside class="sidebar" aria-label="Menu do CRM">
        <div class="side-head">
          <img src="assets/img/logo.svg" alt="Dra. Israely Borges" class="side-logo-full">
          <span class="crm-pill">HOF</span>
        </div>
        <nav class="side-nav">
          ${items.map((it) => `
            <button type="button" class="nav-item ${state.view === it.id ? 'active' : ''}" data-nav="${it.id}">
              ${it.icon}<span>${it.label}</span>
              ${it.badge ? `<span class="nav-count ${it.warn ? 'warn' : ''}">${it.badge}</span>` : ''}
            </button>
          `).join('')}
        </nav>
        <div class="side-foot">
          <div class="avatar">${esc(initials(state.user.name))}</div>
          <div class="user-meta">
            <div class="user-name">${esc(state.user.name)}</div>
            <div class="user-role">Administradora</div>
          </div>
          <button type="button" class="logout-btn" id="logoutBtn">Sair</button>
        </div>
      </aside>
    `;
  }

  function renderMobileChrome() {
    const tabs = [
      { id: 'today', label: 'Hoje', icon: HOF.ICONS.today },
      { id: 'funnel', label: 'Funil', icon: HOF.ICONS.funnel },
      { id: 'patients', label: 'Pacientes', icon: HOF.ICONS.patients },
      { id: 'agenda', label: 'Agenda', icon: HOF.ICONS.agenda },
      { id: 'finance', label: 'Financeiro', icon: HOF.ICONS.finance }
    ];
    return `
      <header class="mobile-header">
        <div class="mobile-header-left">
          <img src="assets/img/logo.svg" alt="Dra. Israely Borges">
        </div>
        <div class="mobile-header-right">
          <button type="button" class="mob-icon-btn ${state.view === 'inventory' ? 'active' : ''}" data-nav="inventory" aria-label="Estoque">${HOF.ICONS.inventory}</button>
          <button type="button" class="mob-icon-btn ${state.view === 'settings' ? 'active' : ''}" data-nav="settings" aria-label="Configurações">${HOF.ICONS.settings}</button>
          <button type="button" class="logout-btn" id="mobLogoutBtn">Sair</button>
        </div>
      </header>
      <nav class="mobile-nav" aria-label="Navegação móvel">
        ${tabs.map((t) => `
          <button type="button" class="mob-tab ${state.view === t.id ? 'active' : ''}" data-nav="${t.id}">
            ${t.icon}<span>${t.label}</span>
          </button>
        `).join('')}
      </nav>
    `;
  }

  function renderTodayView() {
    const today = todayIso();
    const curMonth = today.slice(0, 7);
    const sessionsMonth = (state.crm?.sessions || []).filter((s) => (s.date || '').startsWith(curMonth));
    const grossMonth = sessionsMonth.reduce((a, s) => a + (Number(s.totalValue) || 0), 0);
    const costMonth = sessionsMonth.reduce((a, s) => a + (Number(s.totalMaterialCost) || 0), 0);
    const clinicExpMonth = (state.crm?.expenses || [])
      .filter((ex) => ex.scope !== 'pessoal' && (ex.dueDate || ex.date || '').startsWith(curMonth))
      .reduce((a, ex) => a + (Number(ex.amount) || 0), 0);
    const profitMonth = grossMonth - costMonth;

    const leads = state.crm?.leads || [];
    const openLeads = leads.filter((l) => !['fechado', 'perdido'].includes(l.stage));
    const todayAppts = (state.crm?.appointments || [])
      .filter((a) => a.date === today && a.status !== 'cancelado')
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

    const allReminders = getReminderQueue();
    const filteredRem = state.reminderFilter === 'all' ? allReminders : allReminders.filter((r) => r.kind === state.reminderFilter);
    const birthdays = (state.crm?.patients || []).filter(isPatientBirthdayMonth);

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Resumo Diário</div>
            <h1 class="page-h1">Olá, ${esc(state.user.name.split(' ')[0])}</h1>
            <p class="page-sub">Consultas de hoje, lembretes de retorno/reativação e acompanhamento do funil.</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn-secondary" id="quickNewApptBtn">${HOF.ICONS.plus}<span>Agendar</span></button>
            <button type="button" class="btn-secondary" id="quickNewPatientBtn">${HOF.ICONS.plus}<span>Nova Paciente</span></button>
            <button type="button" class="btn-primary" id="quickNewLeadBtn">${HOF.ICONS.plus}<span>Novo Lead</span></button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight">
            <div class="kpi-label">Faturamento do Mês</div>
            <div class="kpi-val">${esc(fmtMoney(grossMonth))}</div>
            <div class="kpi-sub">${clinicExpMonth > 0 ? `Gastos clínica: ${esc(fmtMoney(clinicExpMonth))} · Saldo: ${esc(fmtMoney(grossMonth - clinicExpMonth))}` : `Lucro est.: ${esc(fmtMoney(profitMonth))} (${sessionsMonth.length} atend.)`}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Consultas Hoje</div>
            <div class="kpi-val">${todayAppts.length}</div>
            <div class="kpi-sub">${todayAppts.filter((a) => a.status === 'confirmado').length} confirmada(s)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Lembretes Pendentes</div>
            <div class="kpi-val">${allReminders.length}</div>
            <div class="kpi-sub">Pós-op, retornos e reativações</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Leads no Funil</div>
            <div class="kpi-val">${openLeads.length}</div>
            <div class="kpi-sub">${esc(fmtMoney(openLeads.reduce((a, l) => a + (Number(l.value) || 0), 0)))} em potencial</div>
          </div>
        </div>

        <div class="funnel-strip">
          ${HOF.STAGES.map((st) => {
            const list = leads.filter((l) => l.stage === st.id);
            const sum = list.reduce((a, b) => a + (Number(b.value) || 0), 0);
            return `
              <button type="button" class="funnel-step" data-jump-stage="${st.id}">
                <div class="funnel-step-lbl">${esc(st.label)}</div>
                <div class="funnel-step-num">${list.length}</div>
                <div class="funnel-step-val">${esc(fmtMoney(sum))}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="two-col">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Fila de Lembretes WhatsApp</h2>
              <span class="badge ${allReminders.length ? 'warn' : 'ok'}">${allReminders.length} pendente(s)</span>
            </div>
            <div class="filter-pills" style="margin-bottom:12px;">
              ${[
                { id: 'all', lbl: `Todos (${allReminders.length})` },
                { id: 'postOp', lbl: 'Pós-Op' },
                { id: 'review', lbl: 'Retorno 15d' },
                { id: 'maintenance', lbl: 'Reativação' },
                { id: 'followup', lbl: 'Leads' }
              ].map((f) => `<button type="button" class="filter-pill ${state.reminderFilter === f.id ? 'active' : ''}" data-rem-filter="${f.id}">${f.lbl}</button>`).join('')}
            </div>
            ${!filteredRem.length ? '<div class="empty-box">Nenhum lembrete pendente neste filtro.</div>' : `
              <div class="alert-list">
                ${filteredRem.map((r) => `
                  <div class="alert-item">
                    <div class="alert-main">
                      <div class="alert-name">${esc(r.patient ? r.patient.name : r.lead.name)}</div>
                      <div class="alert-meta">
                        <span class="badge ${r.badge}">${esc(r.kindLabel)}</span>
                        <span>${r.diff < 0 ? `Atrasado ${Math.abs(r.diff)}d` : (r.diff === 0 ? 'Hoje' : `Em ${r.diff}d`)}</span>
                      </div>
                      <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">${esc(r.sub)}</div>
                    </div>
                    <div class="alert-actions">
                      ${r.kind === 'followup' ? `
                        <a class="btn-whatsapp sm" href="${esc(r.waUrl)}" target="_blank" rel="noopener">${HOF.ICONS.whatsapp}<span>Chamar</span></a>
                        <button type="button" class="btn-secondary sm" data-edit-lead="${esc(r.id)}">Abrir</button>
                      ` : `
                        <a class="btn-whatsapp sm" data-wa-mark="${esc(r.kind)}" data-wa-id="${esc(r.id)}" href="${esc(r.waUrl)}" target="_blank" rel="noopener">${HOF.ICONS.whatsapp}<span>Enviar</span></a>
                        <button type="button" class="btn-secondary sm" data-mark-sent="${esc(r.kind)}" data-mark-id="${esc(r.id)}">Feito</button>
                        <button type="button" class="btn-secondary sm" data-edit-patient="${esc(r.patient.id)}">Ficha</button>
                      `}
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </section>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Agenda de Hoje</h2>
                <button type="button" class="btn-secondary sm" data-nav="agenda">Ver Agenda</button>
              </div>
              ${!todayAppts.length ? '<div class="empty-box">Nenhuma consulta agendada para hoje.</div>' : `
                <div class="alert-list">
                  ${todayAppts.map((a) => `
                    <div class="alert-item">
                      <div class="alert-main">
                        <div class="alert-name">${esc(a.startTime)} · ${esc(a.patientName)}</div>
                        <div class="alert-meta">
                          <span class="badge ${a.status === 'confirmado' ? 'ok' : (a.status === 'concluido' ? 'info' : 'accent')}">${esc(a.status)}</span>
                          <span>${esc(a.procedureName || a.type)}</span>
                        </div>
                      </div>
                      <div class="alert-actions">
                        ${a.phone ? `<a class="btn-whatsapp sm" data-wa-mark="appointment" data-wa-id="${esc(a.id)}" href="${esc(HOF.buildWaUrl(a.phone, 'appointmentConfirm', { nome: (a.patientName || '').split(' ')[0], data: fmtDateBr(a.date), hora: a.startTime, procedimento: a.procedureName || a.type }))}" target="_blank" rel="noopener">${HOF.ICONS.whatsapp}<span>Confirmar</span></a>` : ''}
                        <button type="button" class="btn-secondary sm" data-edit-appt="${esc(a.id)}">Editar</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Aniversariantes do Mês</h2>
                <span class="badge rose">${birthdays.length} paciente(s)</span>
              </div>
              ${!birthdays.length ? '<div class="empty-box">Nenhuma aniversariante cadastrada neste mês.</div>' : `
                <div class="alert-list">
                  ${birthdays.map((p) => `
                    <div class="alert-item">
                      <div class="alert-main">
                        <div class="alert-name">${esc(p.name)}</div>
                        <div class="alert-meta">Dia ${esc(p.birthDate.slice(8, 10))}/${esc(p.birthDate.slice(5, 7))}</div>
                      </div>
                      <div class="alert-actions">
                        ${p.phone ? `<a class="btn-whatsapp sm" href="${esc(HOF.buildWaUrl(p.phone, 'birthdayWish', { nome: p.name.split(' ')[0] }))}" target="_blank" rel="noopener">${HOF.ICONS.whatsapp}<span>Parabéns</span></a>` : '<span class="badge muted">Sem WhatsApp</span>'}
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </section>
          </div>
        </div>
        ${HOF.renderTodayExtras ? HOF.renderTodayExtras() : ''}
      </div>
    `;
  }

  function getFilteredLeads() {
    const q = state.leadSearch.trim().toLowerCase();
    return (state.crm?.leads || []).filter((l) => {
      if (state.funnelMode === 'list' && state.leadStageFilter !== 'all' && l.stage !== state.leadStageFilter) return false;
      if (!q) return true;
      return (l.name || '').toLowerCase().includes(q)
        || (l.phone || '').includes(q.replace(/\D+/g, '') || q)
        || (l.procedureName || '').toLowerCase().includes(q)
        || (l.source || '').toLowerCase().includes(q);
    });
  }

  function renderFunnelContent() {
    const leads = getFilteredLeads();
    const today = todayIso();
    if (state.funnelMode === 'kanban') {
      return `
        <div class="kanban-wrap">
          ${HOF.STAGES.map((st) => {
            const colLeads = leads.filter((l) => l.stage === st.id);
            const colSum = colLeads.reduce((a, b) => a + (Number(b.value) || 0), 0);
            return `
              <div class="kanban-col" data-drop-stage="${st.id}">
                <div class="kanban-col-head">
                  <div>
                    <div class="kanban-col-title">${esc(st.label)}</div>
                    <div class="kanban-col-sub">${esc(fmtMoney(colSum))}</div>
                  </div>
                  <span class="badge ${st.badge}">${colLeads.length}</span>
                </div>
                <div class="kanban-list">
                  ${!colLeads.length ? '<div class="empty-box" style="padding:12px 6px;font-size:0.78rem;">Sem leads</div>' : colLeads.map((l) => {
                    const followBadge = l.nextFollowUp && !['fechado', 'perdido'].includes(l.stage)
                      ? (l.nextFollowUp <= today
                        ? `<span class="badge ${l.nextFollowUp < today ? 'danger' : 'warn'}">${l.nextFollowUp < today ? 'Atrasado' : 'Hoje'}</span>`
                        : `<span class="badge muted">${fmtDateBr(l.nextFollowUp)}</span>`)
                      : '';
                    return `
                      <div class="lead-card" draggable="true" data-drag-lead="${esc(l.id)}" data-edit-lead="${esc(l.id)}">
                        <div class="lead-card-name">${esc(l.name)}</div>
                        <div class="lead-card-meta">${esc(formatPhone(l.phone))} · ${esc(l.source || 'Instagram')}</div>
                        <div class="lead-card-foot">
                          <span class="lead-card-val">${esc(l.procedureName || 'Avaliação')} · ${esc(fmtMoney(l.value))}</span>
                          ${followBadge}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    return `
      <div class="table-panel">
        ${!leads.length ? '<div class="empty-box" style="margin-top:12px;">Nenhum lead encontrado.</div>' : `
          <table class="data-table responsive">
            <thead>
              <tr><th>Lead</th><th>WhatsApp</th><th>Origem</th><th>Etapa</th><th>Procedimento / Valor</th><th>Follow-up</th><th>Ações</th></tr>
            </thead>
            <tbody>
              ${leads.map((l) => {
                const st = getStageObj(l.stage);
                return `
                  <tr>
                    <td data-label="Lead"><strong>${esc(l.name)}</strong></td>
                    <td data-label="WhatsApp">${esc(formatPhone(l.phone))}</td>
                    <td data-label="Origem">${esc(l.source || '—')}</td>
                    <td data-label="Etapa"><span class="badge ${st.badge}">${esc(st.label)}</span></td>
                    <td data-label="Procedimento">${esc(l.procedureName || '—')} · <strong>${esc(fmtMoney(l.value))}</strong></td>
                    <td data-label="Follow-up">${esc(fmtDateBr(l.nextFollowUp))}</td>
                    <td data-label="Ações">
                      <div class="row-actions">
                        <a class="btn-whatsapp sm" href="${esc(HOF.buildWaUrl(l.phone, 'leadFollowup', { nome: l.name.split(' ')[0], procedimento: l.procedureName || 'harmonização' }))}" target="_blank" rel="noopener">${HOF.ICONS.whatsapp}<span>Zap</span></a>
                        <button type="button" class="btn-secondary sm" data-edit-lead="${esc(l.id)}">Abrir</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `}
      </div>
    `;
  }

  function renderFunnelView() {
    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Captação</div>
            <h1 class="page-h1">Funil de Leads</h1>
            <p class="page-sub">Acompanhe interessadas, arraste entre etapas e converta em ficha de paciente em 1 clique.</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn-secondary" id="exportLeadsBtn">${HOF.ICONS.download}<span>CSV</span></button>
            <button type="button" class="btn-primary" id="newLeadBtn">${HOF.ICONS.plus}<span>Novo Lead</span></button>
          </div>
        </div>
        <div class="toolbar">
          <div class="search-box">
            <input type="search" class="form-input" id="leadSearchInput" placeholder="Buscar por nome, WhatsApp, procedimento..." value="${esc(state.leadSearch)}">
          </div>
          <div class="view-toggle">
            <button type="button" class="${state.funnelMode === 'kanban' ? 'active' : ''}" data-funnel-mode="kanban">Kanban</button>
            <button type="button" class="${state.funnelMode === 'list' ? 'active' : ''}" data-funnel-mode="list">Lista</button>
          </div>
        </div>
        ${state.funnelMode === 'list' ? `
          <div class="filter-pills" style="margin-bottom:14px;">
            <button type="button" class="filter-pill ${state.leadStageFilter === 'all' ? 'active' : ''}" data-stage-filter="all">Todos</button>
            ${HOF.STAGES.map((st) => `<button type="button" class="filter-pill ${state.leadStageFilter === st.id ? 'active' : ''}" data-stage-filter="${st.id}">${esc(st.label)}</button>`).join('')}
          </div>
        ` : ''}
        <div id="funnelResults">${renderFunnelContent()}</div>
      </div>
    `;
  }

  function renderPatientsTable() {
    const all = state.crm?.patients || [];
    const q = state.patientSearch.trim().toLowerCase();
    const qDigits = q.replace(/\D+/g, '');

    const filtered = all.filter((p) => {
      const sessions = HOF.getPatientSessions(p.id);
      if (state.patientFilter === 'reactivation' && !isPatientInReactivation(p.id)) return false;
      if (state.patientFilter === 'review' && !sessions.some((s) => s.reviewDate && !s.reviewSentAt && (diffDaysFromToday(s.reviewDate) ?? 99) <= 7)) return false;
      if (state.patientFilter === 'pending' && !sessions.some((s) => s.paymentStatus !== 'paid')) return false;
      if (state.patientFilter === 'birthday' && !isPatientBirthdayMonth(p)) return false;
      if (!q) return true;
      return (p.name || '').toLowerCase().includes(q)
        || (qDigits && (p.phone || '').includes(qDigits))
        || (qDigits && (p.cpf || '').replace(/\D+/g, '').includes(qDigits))
        || (p.specialConditions || '').toLowerCase().includes(q)
        || (p.instagram || '').toLowerCase().includes(q);
    }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

    if (!filtered.length) return '<div class="empty-box" style="margin-top:12px;">Nenhuma paciente encontrada neste filtro.</div>';

    return `
      <table class="data-table responsive">
        <thead>
          <tr><th>Paciente</th><th>WhatsApp</th><th>Condição Especial</th><th>Último Procedimento</th><th>Total Investido</th><th>Ações</th></tr>
        </thead>
        <tbody>
          ${filtered.map((p) => {
            const sessions = HOF.getPatientSessions(p.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            const last = sessions[0];
            const total = sessions.reduce((a, s) => a + (Number(s.totalValue) || 0), 0);
            const hasPend = sessions.some((s) => s.paymentStatus !== 'paid');
            const react = isPatientInReactivation(p.id);
            const lastProcs = last ? (last.items || []).map((i) => i.procedureName).join(', ') : '—';
            return `
              <tr>
                <td data-label="Paciente">
                  <strong>${esc(p.name)}</strong>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px;">
                    ${react ? '<span class="badge accent">Reativar</span>' : ''}
                    ${hasPend ? '<span class="badge warn">Pag. Pendente</span>' : ''}
                  </div>
                </td>
                <td data-label="WhatsApp">${p.phone ? esc(formatPhone(p.phone)) : '<span style="color:var(--muted);">—</span>'}</td>
                <td data-label="Condição Especial">${p.specialConditions ? `<span class="badge danger">${esc(p.specialConditions)}</span>` : '<span style="color:var(--muted);">Nenhuma</span>'}</td>
                <td data-label="Último Proc.">${last ? `${esc(lastProcs)} <span style="color:var(--muted);">(${fmtDateBr(last.date)})</span>` : '—'}</td>
                <td data-label="Total Investido"><strong>${esc(fmtMoney(total))}</strong></td>
                <td data-label="Ações">
                  <div class="row-actions">
                    <button type="button" class="btn-primary sm" data-edit-patient="${esc(p.id)}">Abrir Ficha</button>
                    <button type="button" class="btn-secondary sm" data-quick-session="${esc(p.id)}">+ Procedimento</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderPatientsView() {
    const all = state.crm?.patients || [];
    const reactCount = all.filter((p) => isPatientInReactivation(p.id)).length;
    const bdayCount = all.filter(isPatientBirthdayMonth).length;
    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Prontuário & Relacionamento</div>
            <h1 class="page-h1">Pacientes & Radar de Reativação</h1>
            <p class="page-sub">Fichas clínicas, condições especiais, histórico de aplicações, fotos Antes & Depois e orçamentos.</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn-secondary" id="exportPatientsBtn">${HOF.ICONS.download}<span>CSV</span></button>
            <button type="button" class="btn-primary" id="newPatientBtn">${HOF.ICONS.plus}<span>Nova Paciente</span></button>
          </div>
        </div>
        <div class="toolbar">
          <div class="search-box">
            <input type="search" class="form-input" id="patientSearchInput" placeholder="Buscar por nome, WhatsApp ou condição especial..." value="${esc(state.patientSearch)}">
          </div>
        </div>
        <div class="filter-pills" style="margin-bottom:16px;">
          <button type="button" class="filter-pill ${state.patientFilter === 'all' ? 'active' : ''}" data-pat-filter="all">Todas (${all.length})</button>
          <button type="button" class="filter-pill ${state.patientFilter === 'reactivation' ? 'active' : ''}" data-pat-filter="reactivation">Radar Reativação (${reactCount})</button>
          <button type="button" class="filter-pill ${state.patientFilter === 'review' ? 'active' : ''}" data-pat-filter="review">Retornos Próximos</button>
          <button type="button" class="filter-pill ${state.patientFilter === 'pending' ? 'active' : ''}" data-pat-filter="pending">Pag. Pendente</button>
          <button type="button" class="filter-pill ${state.patientFilter === 'birthday' ? 'active' : ''}" data-pat-filter="birthday">Aniversariantes (${bdayCount})</button>
        </div>
        <div class="table-panel" id="patientsTableWrap">${renderPatientsTable()}</div>
      </div>
    `;
  }

  function getWeekDates(baseIso) {
    const [y, m, d] = (baseIso || todayIso()).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const dayOfWeek = dt.getDay(); // 0=Sun
    const diffToMon = dayOfWeek === 0 ? -6 : (1 - dayOfWeek);
    dt.setDate(dt.getDate() + diffToMon);
    const days = [];
    const names = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + i);
      const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      days.push({ iso, name: names[i], dayNum: cur.getDate(), monthNum: cur.getMonth() + 1 });
    }
    return days;
  }

  function renderAgendaView() {
    const week = getWeekDates(state.agendaBaseDate);
    const today = todayIso();
    const gcal = state.crm?.settings?.googleCalendar || {};
    const appts = (state.crm?.appointments || []).filter((a) => a.status !== 'cancelado');
    const syncedIds = new Set(appts.map((a) => a.googleEventId).filter(Boolean));
    const extEvents = (state.gcalEvents || []).filter((ev) => !syncedIds.has(ev.googleEventId));

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Atendimentos</div>
            <h1 class="page-h1">Agenda da Clínica</h1>
            <p class="page-sub">
              ${gcal.connected ? `Conectada ao Google Agenda (${esc(gcal.email || 'Conta Google')})` : 'Conecte sua conta do Google Agenda em Configurações para sincronização automática.'}
            </p>
          </div>
          <div class="head-actions">
            ${gcal.connected ? `<button type="button" class="btn-secondary" id="syncGcalBtn">${state.gcalLoading ? 'Sincronizando...' : 'Atualizar Google Agenda'}</button>` : `<button type="button" class="btn-secondary" data-nav="settings">Conectar Google Agenda</button>`}
            <button type="button" class="btn-primary" id="newApptBtn">${HOF.ICONS.plus}<span>Novo Agendamento</span></button>
          </div>
        </div>

        <div class="toolbar">
          <button type="button" class="btn-secondary sm" id="prevWeekBtn">← Semana anterior</button>
          <button type="button" class="btn-secondary sm" id="thisWeekBtn">Hoje</button>
          <button type="button" class="btn-secondary sm" id="nextWeekBtn">Próxima semana →</button>
          <span style="font-weight:700;font-size:0.86rem;color:var(--ink-2);">${fmtDateBr(week[0].iso)} até ${fmtDateBr(week[6].iso)}</span>
          <div class="view-toggle" style="margin-left:auto;">
            <button type="button" class="${state.agendaMode === 'week' ? 'active' : ''}" data-agenda-mode="week">Semana</button>
            <button type="button" class="${state.agendaMode === 'list' ? 'active' : ''}" data-agenda-mode="list">Lista</button>
          </div>
        </div>

        ${state.agendaMode === 'week' ? `
          <div class="agenda-week-grid">
            ${week.map((d) => {
              const dayAppts = appts.filter((a) => a.date === d.iso).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              const dayExt = extEvents.filter((ev) => (ev.start || '').slice(0, 10) === d.iso);
              return `
                <div class="agenda-day-col ${d.iso === today ? 'today' : ''}">
                  <div class="agenda-day-head">
                    <span class="agenda-day-name">${d.name} · ${String(d.dayNum).padStart(2, '0')}/${String(d.monthNum).padStart(2, '0')}</span>
                    <button type="button" class="btn-secondary sm" data-new-appt-date="${d.iso}" style="padding:2px 7px;">+</button>
                  </div>
                  ${!dayAppts.length && !dayExt.length ? '<div style="font-size:0.76rem;color:var(--muted);padding:12px 0;text-align:center;">Livre</div>' : ''}
                  ${dayAppts.map((a) => `
                    <div class="agenda-slot" data-edit-appt="${esc(a.id)}">
                      <div class="agenda-slot-time">${esc(a.startTime)} (${a.durationMin || 60}m) ${a.googleEventId ? '· G' : ''}</div>
                      <div class="agenda-slot-title">${esc(a.patientName)}</div>
                      <div class="agenda-slot-sub">${esc(a.procedureName || a.type)}</div>
                    </div>
                  `).join('')}
                  ${dayExt.map((ev) => `
                    <div class="agenda-slot gcal-ext" data-import-gcal="${esc(ev.googleEventId)}" title="Clique para editar ou vincular a uma paciente no CRM">
                      <div class="agenda-slot-time">${ev.allDay ? 'Dia todo' : esc((ev.start || '').slice(11, 16))} · Google</div>
                      <div class="agenda-slot-title">${esc(ev.summary)}</div>
                    </div>
                  `).join('')}
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="table-panel">
            ${!appts.length ? '<div class="empty-box" style="margin-top:12px;">Nenhum agendamento cadastrado.</div>' : `
              <table class="data-table responsive">
                <thead><tr><th>Data / Hora</th><th>Paciente</th><th>Procedimento</th><th>Status</th><th>Google</th><th>Ações</th></tr></thead>
                <tbody>
                  ${appts.slice().sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)).map((a) => `
                    <tr>
                      <td data-label="Data / Hora"><strong>${fmtDateBr(a.date)}</strong> às ${esc(a.startTime)}</td>
                      <td data-label="Paciente"><strong>${esc(a.patientName)}</strong></td>
                      <td data-label="Procedimento">${esc(a.procedureName || a.type)}</td>
                      <td data-label="Status"><span class="badge accent">${esc(a.status)}</span></td>
                      <td data-label="Google">${a.googleEventId ? '<span class="badge ok">Sincronizado</span>' : '<span class="badge muted">Local</span>'}</td>
                      <td data-label="Ações"><button type="button" class="btn-secondary sm" data-edit-appt="${esc(a.id)}">Editar</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            `}
          </div>
        `}
      </div>
    `;
  }

  function getFilteredFinanceSessions() {
    const month = state.financeMonth || todayIso().slice(0, 7);
    const scope = state.financeScope || 'month';
    const all = state.crm?.sessions || [];
    const list = scope === 'all'
      ? all.slice()
      : scope === 'year'
        ? all.filter((s) => (s.date || '').startsWith(month.slice(0, 4)))
        : all.filter((s) => (s.date || '').startsWith(month));
    return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  HOF.getFilteredFinanceSessions = getFilteredFinanceSessions;

  function renderFinanceView() {
    const month = state.financeMonth || todayIso().slice(0, 7);
    const scope = state.financeScope || 'month';
    const year = month.slice(0, 4);
    const sessions = getFilteredFinanceSessions();
    const scopeText = scope === 'all' ? 'no total' : (scope === 'year' ? `em ${year}` : 'no mês');
    const emptyText = scope === 'all'
      ? 'Nenhum atendimento registrado até o momento.'
      : (scope === 'year' ? `Nenhum atendimento registrado em ${year}.` : 'Nenhum atendimento registrado neste mês.');
    const gross = sessions.reduce((a, s) => a + (Number(s.totalValue) || 0), 0);
    const matCost = sessions.reduce((a, s) => a + (Number(s.totalMaterialCost) || 0), 0);
    const profit = gross - matCost;
    const margin = gross > 0 ? Math.round((profit / gross) * 100) : 0;
    const pending = sessions.reduce((a, s) => a + Math.max(0, (Number(s.totalValue) || 0) - (Number(s.paidAmount) || 0)), 0);

    const byMethod = {};
    HOF.PAY_METHODS.forEach((m) => { byMethod[m.id] = { label: m.label, val: 0, count: 0 }; });
    const byProc = {};

    sessions.forEach((s) => {
      const mKey = byMethod[s.paymentMethod] ? s.paymentMethod : 'pix';
      byMethod[mKey].val += Number(s.totalValue) || 0;
      byMethod[mKey].count += 1;
      (s.items || []).forEach((it) => {
        const name = it.procedureName || 'Outro';
        if (!byProc[name]) byProc[name] = { name, count: 0, val: 0, cost: 0 };
        byProc[name].count += 1;
        byProc[name].val += Number(it.price) || 0;
        byProc[name].cost += Number(it.materialCost) || 0;
      });
    });

    const procRows = Object.values(byProc).sort((a, b) => b.val - a.val);
    const maxProcVal = Math.max(1, ...procRows.map((x) => x.val));

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Resultados</div>
            <h1 class="page-h1">Financeiro & Lucro Líquido</h1>
            <p class="page-sub">Faturamento, custo de insumos, lucro real e formas de pagamento.</p>
          </div>
          <div class="head-actions">
            <select class="form-select" id="finScopeSelect" style="width:auto;">
              <option value="month" ${scope === 'month' ? 'selected' : ''}>Mês selecionado</option>
              <option value="year" ${scope === 'year' ? 'selected' : ''}>Ano inteiro (${esc(year)})</option>
              <option value="all" ${scope === 'all' ? 'selected' : ''}>Todo o período</option>
            </select>
            ${scope === 'all' ? '' : `<input type="month" class="form-input" id="finMonthInput" value="${esc(month)}" style="width:auto;">`}
            <button type="button" class="btn-secondary" id="exportFinanceBtn">${HOF.ICONS.download}<span>Exportar CSV</span></button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight">
            <div class="kpi-label">Faturamento Bruto</div>
            <div class="kpi-val">${esc(fmtMoney(gross))}</div>
            <div class="kpi-sub">${sessions.length} atendimento(s) ${scopeText}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Custo de Insumos</div>
            <div class="kpi-val">${esc(fmtMoney(matCost))}</div>
            <div class="kpi-sub">Produtos e seringas utilizados</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Lucro Líquido Real</div>
            <div class="kpi-val" style="color:var(--ok);">${esc(fmtMoney(profit))}</div>
            <div class="kpi-sub">Margem de ${margin}%</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">A Receber / Pendente</div>
            <div class="kpi-val" style="color:var(--warn);">${esc(fmtMoney(pending))}</div>
            <div class="kpi-sub">Valores em aberto ${scopeText}</div>
          </div>
        </div>

        <div class="two-col" style="margin-bottom:18px;">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Faturamento por Procedimento</h2></div>
            ${!procRows.length ? '<div class="empty-box">Sem procedimentos lançados neste período.</div>' : procRows.map((pr) => `
              <div class="bar-row">
                <div class="bar-top">
                  <span><strong>${esc(pr.name)}</strong> (${pr.count}x)</span>
                  <span>${esc(fmtMoney(pr.val))} <span style="color:var(--ok);font-size:0.78rem;">(Lucro ${esc(fmtMoney(pr.val - pr.cost))})</span></span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.round((pr.val / maxProcVal) * 100)}%"></div></div>
              </div>
            `).join('')}
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Por Forma de Pagamento</h2></div>
            ${Object.values(byMethod).filter((m) => m.count > 0).length === 0 ? '<div class="empty-box">Sem recebimentos neste período.</div>' : Object.values(byMethod).filter((m) => m.count > 0).map((m) => `
              <div class="bar-row">
                <div class="bar-top">
                  <span><strong>${esc(m.label)}</strong> (${m.count}x)</span>
                  <span>${esc(fmtMoney(m.val))}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${gross > 0 ? Math.round((m.val / gross) * 100) : 0}%"></div></div>
              </div>
            `).join('')}
          </section>
        </div>

        <div class="table-panel">
          <div class="panel-head" style="padding-top:12px;">
            <h2 class="panel-title">${scope === 'all' ? 'Lançamentos (Todo o Período)' : (scope === 'year' ? `Lançamentos de ${esc(year)}` : 'Lançamentos do Mês')}</h2>
          </div>
          ${!sessions.length ? `<div class="empty-box">${emptyText}</div>` : `
            <table class="data-table responsive">
              <thead><tr><th>Data</th><th>Paciente</th><th>Procedimentos</th><th>Pagamento</th><th>Valor</th><th>Status</th></tr></thead>
              <tbody>
                ${sessions.map((s) => {
                  const mObj = HOF.PAY_METHODS.find((m) => m.id === s.paymentMethod) || { label: s.paymentMethod };
                  return `
                    <tr>
                      <td data-label="Data">${fmtDateBr(s.date)}</td>
                      <td data-label="Paciente"><button type="button" class="btn-secondary sm" data-edit-patient="${esc(s.patientId)}">${esc(s.patientName)}</button></td>
                      <td data-label="Procedimentos">${esc((s.items || []).map((i) => i.procedureName).join(', '))}</td>
                      <td data-label="Pagamento">${esc(mObj.label)}${Number(s.installments) > 1 ? ` (${s.installments}x)` : ''}</td>
                      <td data-label="Valor"><strong>${esc(fmtMoney(s.totalValue))}</strong></td>
                      <td data-label="Status"><span class="badge ${s.paymentStatus === 'paid' ? 'ok' : (s.paymentStatus === 'partial' ? 'warn' : 'danger')}">${s.paymentStatus === 'paid' ? 'Pago' : (s.paymentStatus === 'partial' ? 'Parcial' : 'Pendente')}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  }

  function renderSettingsView() {
    const s = state.crm?.settings || {};
    const procs = state.procsDraft || JSON.parse(JSON.stringify(getProcedures()));
    const tpl = s.templates || {};
    const rc = s.reminderConfig || {};
    const gcal = s.googleCalendar || {};
    const redirectUri = HOF.buildPublicUrl('google-callback.php');

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Personalização</div>
            <h1 class="page-h1">Configurações da Clínica</h1>
            <p class="page-sub">Tabela de valores, prazos e mensagens de WhatsApp, Google Agenda e equipe.</p>
          </div>
        </div>

        <div class="settings-stack">
          <form class="panel" id="settingsForm">
            <div class="panel-head"><h2 class="panel-title">Dados da Clínica</h2></div>
            <div class="form-grid-3">
              <div class="form-group"><label for="cfgBrand">Nome / Profissional</label><input class="form-input" id="cfgBrand" value="${esc(s.brandName || '')}"></div>
              <div class="form-group"><label for="cfgSub">Especialidade</label><input class="form-input" id="cfgSub" value="${esc(s.brandSubtitle || '')}"></div>
              <div class="form-group"><label for="cfgCro">CRO / Registro</label><input class="form-input" id="cfgCro" value="${esc(s.clinicCro || '')}" placeholder="Ex: CRO-MT 0000"></div>
              <div class="form-group"><label for="cfgPhone">WhatsApp da Clínica</label><input class="form-input" id="cfgPhone" value="${esc(formatPhone(s.clinicPhone || ''))}" placeholder="(66) 99999-9999"></div>
              <div class="form-group span-2-desktop"><label for="cfgAddr">Endereço da Clínica</label><input class="form-input" id="cfgAddr" value="${esc(s.clinicAddress || '')}" placeholder="Rua, número, bairro, cidade"></div>
            </div>

            <div class="panel-head" style="margin-top:16px;">
              <h2 class="panel-title">Tabela de Procedimentos & Valores</h2>
              <button type="button" class="btn-secondary sm" id="addProcRowBtn">${HOF.ICONS.plus}<span>Adicionar Procedimento</span></button>
            </div>
            <div class="proc-edit-head">
              <span>Procedimento</span>
              <span>Valor (R$)</span>
              <span>Insumo (R$)</span>
              <span>Revisão (d)</span>
              <span>Reaplic. (d)</span>
              <span>Duração (min)</span>
              <span></span>
            </div>
            ${procs.map((p, idx) => `
              <div class="proc-edit-row">
                <div class="proc-field proc-field-name">
                  <span class="proc-field-label">Procedimento</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="name" value="${esc(p.name)}" required placeholder="Nome do procedimento">
                </div>
                <div class="proc-field">
                  <span class="proc-field-label">Valor (R$)</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="price" type="number" min="0" step="0.01" value="${esc(p.price)}" required>
                </div>
                <div class="proc-field">
                  <span class="proc-field-label">Insumo (R$)</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="materialCost" type="number" min="0" step="0.01" value="${esc(p.materialCost ?? 0)}">
                </div>
                <div class="proc-field">
                  <span class="proc-field-label">Revisão (dias)</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="reviewDays" type="number" min="0" value="${esc(p.reviewDays ?? 15)}">
                </div>
                <div class="proc-field">
                  <span class="proc-field-label">Reaplicação (dias)</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="maintenanceDays" type="number" min="0" value="${esc(p.maintenanceDays ?? 180)}">
                </div>
                <div class="proc-field">
                  <span class="proc-field-label">Duração (min)</span>
                  <input class="form-input" data-proc-idx="${idx}" data-proc-field="durationMin" type="number" min="15" value="${esc(p.durationMin ?? 60)}">
                </div>
                <div class="proc-field-action">
                  <button type="button" class="btn-danger sm" data-del-proc="${idx}" ${procs.length <= 1 ? 'disabled' : ''}>Remover</button>
                </div>
              </div>
            `).join('')}

            <div class="panel-head" style="margin-top:20px;"><h2 class="panel-title">Prazos dos Lembretes Automáticos</h2></div>
            <div class="form-grid-3">
              <div class="form-group"><label for="rcPostOp">Pós-Procedimento (dias após)</label><input class="form-input" id="rcPostOp" type="number" min="0" value="${esc(rc.postOpDays ?? 1)}"></div>
              <div class="form-group"><label for="rcReview">Revisão (avisar dias antes)</label><input class="form-input" id="rcReview" type="number" min="0" value="${esc(rc.reviewAdvanceDays ?? 3)}"></div>
              <div class="form-group"><label for="rcReact">Reativação (avisar dias antes)</label><input class="form-input" id="rcReact" type="number" min="0" value="${esc(rc.reactivationAdvanceDays ?? 15)}"></div>
            </div>

            <div class="panel-head" style="margin-top:16px;"><h2 class="panel-title">Mensagens Prontas de WhatsApp (1 Clique)</h2></div>
            <p style="font-size:0.82rem;color:var(--muted);margin:-6px 0 12px;">Variáveis: <code>{nome}</code>, <code>{procedimento}</code>, <code>{data}</code>, <code>{hora}</code>, <code>{retorno}</code>, <code>{clinica}</code>, <code>{link}</code>.</p>
            <div class="form-grid-2">
              <div class="form-group"><label for="tplLeadFollowup">Follow-up de Leads</label><textarea class="form-textarea" id="tplLeadFollowup">${esc(tpl.leadFollowup || '')}</textarea></div>
              <div class="form-group"><label for="tplAppointmentConfirm">Confirmação de Horário</label><textarea class="form-textarea" id="tplAppointmentConfirm">${esc(tpl.appointmentConfirm || '')}</textarea></div>
              <div class="form-group"><label for="tplPostOpCheck">Pós-Procedimento (24h/48h)</label><textarea class="form-textarea" id="tplPostOpCheck">${esc(tpl.postOpCheck || '')}</textarea></div>
              <div class="form-group"><label for="tplReviewReminder">Lembrete de Retorno / Revisão</label><textarea class="form-textarea" id="tplReviewReminder">${esc(tpl.reviewReminder || '')}</textarea></div>
              <div class="form-group"><label for="tplReactivationReminder">Reativação / Manutenção</label><textarea class="form-textarea" id="tplReactivationReminder">${esc(tpl.reactivationReminder || '')}</textarea></div>
              <div class="form-group"><label for="tplAnamnesisInvite">Convite Pré-Anamnese Digital</label><textarea class="form-textarea" id="tplAnamnesisInvite">${esc(tpl.anamnesisInvite || '')}</textarea></div>
              <div class="form-group"><label for="tplQuoteSend">Envio de Orçamento</label><textarea class="form-textarea" id="tplQuoteSend">${esc(tpl.quoteSend || '')}</textarea></div>
              <div class="form-group"><label for="tplBirthdayWish">Aniversariantes</label><textarea class="form-textarea" id="tplBirthdayWish">${esc(tpl.birthdayWish || '')}</textarea></div>
            </div>
            <button type="submit" class="btn-primary">Salvar Configurações e Tabela</button>
          </form>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Integração Google Agenda</h2>
              <span class="badge ${gcal.connected ? 'ok' : 'muted'}">${gcal.connected ? ('Conectado: ' + esc(gcal.email || 'Google')) : 'Desconectado'}</span>
            </div>
            <p style="font-size:0.84rem;color:var(--muted);margin-top:0;">
              Para sincronizar automaticamente os horários da clínica com o Google Agenda da Dra. Israely: crie um app OAuth 2.0 no Google Cloud Console com a API <strong>Google Calendar API</strong> ativada e cadastre abaixo a URL de redirecionamento:
            </p>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:14px;flex-wrap:wrap;">
              <div class="code-box" style="flex:1;">${esc(redirectUri)}</div>
              <button type="button" class="btn-secondary sm" data-copy-text="${esc(redirectUri)}">Copiar URI</button>
            </div>
            <form id="gcalSettingsForm">
              <div class="form-grid-3">
                <div class="form-group"><label for="gClientId">Google Client ID</label><input class="form-input" id="gClientId" autocomplete="off" value="${esc(gcal.clientId || '')}" placeholder="xxxx.apps.googleusercontent.com"></div>
                <div class="form-group"><label for="gClientSecret">Google Client Secret</label><input class="form-input" id="gClientSecret" type="password" autocomplete="new-password" placeholder="${gcal.hasClientSecret ? '•••••••• (já salvo — deixe vazio p/ manter)' : 'Cole o Client Secret'}"></div>
                <div class="form-group"><label for="gCalId">ID da Agenda</label><input class="form-input" id="gCalId" value="${esc(gcal.calendarId || 'primary')}" placeholder="primary"></div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="submit" class="btn-secondary">Salvar Credenciais Google</button>
                <button type="button" class="btn-primary" id="connectGoogleBtn">${gcal.connected ? 'Reconectar Conta Google' : 'Conectar com Google Agenda'}</button>
                ${gcal.connected ? `<button type="button" class="btn-secondary" id="pushAllGcalBtn">Enviar Agendamentos Futuros</button>` : ''}
                ${gcal.connected ? `<button type="button" class="btn-danger" id="disconnectGoogleBtn">Desconectar</button>` : ''}
              </div>
            </form>
          </section>

          <div class="two-col">
            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Equipe com Acesso ao CRM</h2>
                <button type="button" class="btn-primary sm" id="newAdminBtn">${HOF.ICONS.plus}<span>Novo Acesso</span></button>
              </div>
              <table class="data-table responsive">
                <thead><tr><th>Nome</th><th>Usuário / WhatsApp</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  ${(state.admins || []).map((a) => `
                    <tr>
                      <td data-label="Nome"><strong>${esc(a.name)}</strong></td>
                      <td data-label="Usuário / WhatsApp">${esc([a.username, formatPhone(a.phone)].filter(Boolean).join(' · '))}</td>
                      <td data-label="Status"><span class="badge ${a.active ? 'ok' : 'muted'}">${a.active ? 'Ativo' : 'Inativo'}</span></td>
                      <td data-label="Ações">
                        <div class="row-actions">
                          <button type="button" class="btn-secondary sm" data-edit-admin="${esc(a.id)}">Editar</button>
                          ${a.id !== state.user.id ? `<button type="button" class="btn-danger sm" data-del-admin="${esc(a.id)}">Excluir</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </section>

            <form class="panel" id="changePassForm">
              <div class="panel-head"><h2 class="panel-title">Alterar Minha Senha</h2></div>
              <div class="form-group"><label for="newMyPass1">Nova senha (mín. 4 caracteres)</label><input class="form-input" id="newMyPass1" type="password" minlength="4" required></div>
              <div class="form-group"><label for="newMyPass2">Confirmar nova senha</label><input class="form-input" id="newMyPass2" type="password" minlength="4" required></div>
              <button type="submit" class="btn-secondary">Atualizar minha senha</button>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  // --- Render & Events ---
  function render(loginError = '') {
    const root = document.getElementById('app');
    if (state.loading) return;
    if (!state.user) {
      root.innerHTML = renderLogin(loginError);
      bindLoginEvents();
      return;
    }

    let body = '';
    if (state.view === 'today') body = renderTodayView();
    else if (state.view === 'funnel') body = renderFunnelView();
    else if (state.view === 'patients') body = renderPatientsView();
    else if (state.view === 'agenda') body = renderAgendaView();
    else if (state.view === 'inventory') body = HOF.renderInventoryView ? HOF.renderInventoryView() : '';
    else if (state.view === 'finance') body = HOF.renderFinanceViewV2 ? HOF.renderFinanceViewV2() : renderFinanceView();
    else if (state.view === 'settings') body = renderSettingsView();

    root.innerHTML = `
      <div class="shell">
        ${renderSidebar()}
        <div class="shell-main">
          ${renderMobileChrome()}
          <main>${body}</main>
        </div>
      </div>
      ${HOF.renderLeadModal()}
      ${HOF.renderPatientModal()}
      ${HOF.renderSessionModal()}
      ${HOF.renderQuoteModal()}
      ${HOF.renderAppointmentModal()}
      ${HOF.renderAdminModal()}
      ${HOF.renderInventoryItemModal ? HOF.renderInventoryItemModal() : ''}
      ${HOF.renderInventoryMoveModal ? HOF.renderInventoryMoveModal() : ''}
      ${HOF.renderExpenseModal ? HOF.renderExpenseModal() : ''}
    `;
    bindAppEvents();
  }
  HOF.render = render;

  async function loadGcalEventsForWeek(forceSync = false) {
    if (!state.crm?.settings?.googleCalendar?.connected) return;
    const week = getWeekDates(state.agendaBaseDate);
    state.gcalLoading = true;
    render();
    try {
      const res = await api('gcal_events', null, {
        start: week[0].iso,
        end: week[6].iso,
        sync: forceSync ? '1' : '0'
      });
      if (res.crm) state.crm = res.crm;
      state.gcalEvents = res.events || [];
      if (forceSync) {
        if (res.syncErrors && res.syncErrors.length) {
          showToast('Aviso Google Agenda: ' + res.syncErrors[0]);
        } else if (res.pushedCount || res.pulledChanges) {
          showToast(`Google Agenda sincronizado! (${res.pushedCount || 0} enviado(s), ${res.pulledChanges || 0} atualizado(s))`);
        } else {
          showToast('Google Agenda atualizado!');
        }
      }
    } catch (e) {
      showToast(e.message);
    } finally {
      state.gcalLoading = false;
      render();
    }
  }

  function openNewLeadModal() {
    const proc = getProcedureById('');
    state.leadModal = {
      name: '', phone: '', instagram: '', source: 'Instagram',
      procedureId: proc.id, procedureName: proc.name, value: proc.price,
      stage: 'novo', nextFollowUp: todayIso(), notes: ''
    };
    render();
  }

  function openNewPatientModal() {
    state.patientTab = 'dados';
    state.patientModal = {
      name: '', phone: '', instagram: '', birthDate: '', cpf: '', referredBy: '',
      specialConditions: '', allergies: '', medications: '', imageConsent: 'pendente', notes: ''
    };
    render();
  }

  function openSessionModalForPatient(patientId, editSession = null) {
    const p = getPatientById(patientId);
    if (!p) return;
    if (editSession) {
      state.sessionModal = JSON.parse(JSON.stringify(editSession));
    } else {
      const proc = getProcedureById('');
      const today = todayIso();
      const postOpDays = Number(state.crm?.settings?.reminderConfig?.postOpDays ?? 1);
      state.sessionModal = {
        patientId: p.id, patientName: p.name, date: today,
        specialConditionSnapshot: p.specialConditions || '',
        items: [{ procedureId: proc.id, procedureName: proc.name, region: '', brand: '', lot: '', quantity: '', price: proc.price, materialCost: proc.materialCost || 0, inventoryId: '', inventoryName: '', inventoryQty: 0, inventoryUnit: '' }],
        discount: 0, paymentMethod: 'pix', installments: 1, paymentStatus: 'paid',
        paidAmount: proc.price, paymentDetails: '',
        postOpDate: postOpDays > 0 ? addDaysIso(today, postOpDays) : '',
        reviewDate: proc.reviewDays > 0 ? addDaysIso(today, proc.reviewDays) : '',
        maintenanceDate: proc.maintenanceDays > 0 ? addDaysIso(today, proc.maintenanceDays) : '',
        notes: ''
      };
    }
    render();
  }

  function openQuoteModalForPatient(patientId, editQuote = null) {
    const p = getPatientById(patientId);
    if (!p) return;
    if (editQuote) {
      state.quoteModal = JSON.parse(JSON.stringify(editQuote));
    } else {
      const proc = getProcedureById('');
      state.quoteModal = {
        patientId: p.id, patientName: p.name, title: 'Plano Full Face Personalizado',
        validUntil: addDaysIso(todayIso(), 15),
        items: [{ procedureId: proc.id, procedureName: proc.name, region: '', price: proc.price }],
        discount: 0, cashPrice: proc.price, installmentPlan: 'Até 10x sem juros no cartão', notes: ''
      };
    }
    render();
  }

  function openNewApptModal(dateIso = '') {
    const proc = getProcedureById('');
    state.appointmentModal = {
      patientId: '', leadId: '', patientName: '', phone: '',
      type: 'procedimento', procedureId: proc.id, procedureName: proc.name,
      date: dateIso || todayIso(), startTime: '09:00', durationMin: proc.durationMin || 60,
      status: 'agendado', notes: ''
    };
    render();
  }

  function bindLoginEvents() {
    const identEl = document.getElementById('loginIdent');
    document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = identEl.value.trim();
      state.loginIdentDraft = identifier;
      const password = document.getElementById('loginPass').value;
      const btn = document.getElementById('loginBtn');
      btn.disabled = true;
      btn.textContent = 'Entrando...';
      try {
        const res = await api('login', { identifier, password });
        state.user = res.user;
        state.crm = res.crm;
        state.view = 'today';
        render();
      } catch (err) {
        render(err.message);
      }
    });
  }

  function bindDynamicListEvents() {
    document.querySelectorAll('[data-drag-lead]').forEach((card) => {
      card.addEventListener('dragstart', () => { state.dragLeadId = card.getAttribute('data-drag-lead'); });
    });
    document.querySelectorAll('[data-drop-stage]').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const stage = col.getAttribute('data-drop-stage');
        const id = state.dragLeadId;
        state.dragLeadId = null;
        if (!id || !stage) return;
        try {
          const res = await api('move_lead', { id, stage });
          state.crm = res.crm;
          showToast('Lead movido!');
          render();
        } catch (err) { showToast(err.message); }
      });
    });

    document.querySelectorAll('[data-edit-lead]').forEach((el) => {
      el.addEventListener('click', () => {
        const l = (state.crm?.leads || []).find((x) => x.id === el.getAttribute('data-edit-lead'));
        if (l) { state.leadModal = JSON.parse(JSON.stringify(l)); render(); }
      });
    });

    document.querySelectorAll('[data-edit-patient]').forEach((el) => {
      el.addEventListener('click', () => {
        const p = getPatientById(el.getAttribute('data-edit-patient'));
        if (p) { state.patientModal = JSON.parse(JSON.stringify(p)); state.patientTab = 'dados'; render(); }
      });
    });

    document.querySelectorAll('[data-quick-session]').forEach((el) => {
      el.addEventListener('click', () => openSessionModalForPatient(el.getAttribute('data-quick-session')));
    });

    document.querySelectorAll('[data-edit-appt]').forEach((el) => {
      el.addEventListener('click', () => {
        const a = (state.crm?.appointments || []).find((x) => x.id === el.getAttribute('data-edit-appt'));
        if (a) { state.appointmentModal = JSON.parse(JSON.stringify(a)); render(); }
      });
    });

    document.querySelectorAll('[data-import-gcal]').forEach((el) => {
      el.addEventListener('click', () => {
        const gid = el.getAttribute('data-import-gcal');
        const ev = (state.gcalEvents || []).find((x) => x.googleEventId === gid);
        if (!ev) return;
        const startDt = ev.start && !ev.allDay ? new Date(ev.start) : null;
        const endDt = ev.end && !ev.allDay ? new Date(ev.end) : null;
        const dateIso = (ev.start || '').slice(0, 10) || todayIso();
        const timeStr = startDt && !Number.isNaN(startDt.getTime())
          ? `${String(startDt.getHours()).padStart(2, '0')}:${String(startDt.getMinutes()).padStart(2, '0')}`
          : '09:00';
        let durMin = 60;
        if (startDt && endDt && !Number.isNaN(startDt.getTime()) && !Number.isNaN(endDt.getTime())) {
          durMin = Math.max(15, Math.min(480, Math.round((endDt.getTime() - startDt.getTime()) / 60000)));
        }
        state.appointmentModal = {
          patientId: '', leadId: '', googleEventId: ev.googleEventId,
          patientName: ev.summary || '', phone: '',
          type: 'procedimento', procedureId: '', procedureName: '',
          date: dateIso, startTime: timeStr, durationMin: durMin,
          status: 'agendado', notes: ''
        };
        render();
      });
    });

    document.querySelectorAll('[data-wa-mark]').forEach((el) => {
      el.addEventListener('click', () => {
        const kind = el.getAttribute('data-wa-mark');
        const id = el.getAttribute('data-wa-id');
        api('mark_reminder_sent', { kind, id }).then((res) => { state.crm = res.crm; }).catch(() => {});
      });
    });

    document.querySelectorAll('[data-mark-sent]').forEach((el) => {
      el.addEventListener('click', async () => {
        try {
          const res = await api('mark_reminder_sent', { kind: el.getAttribute('data-mark-sent'), id: el.getAttribute('data-mark-id') });
          state.crm = res.crm;
          showToast('Lembrete marcado como enviado!');
          render();
        } catch (err) { showToast(err.message); }
      });
    });
  }

  function bindAppEvents() {
    const doLogout = async () => {
      await api('logout', {}).catch(() => {});
      state.user = null;
      state.crm = null;
      state.admins = [];
      state.view = 'today';
      render();
    };
    document.getElementById('logoutBtn')?.addEventListener('click', doLogout);
    document.getElementById('mobLogoutBtn')?.addEventListener('click', doLogout);

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.getAttribute('data-nav');
        if (state.view === 'settings') {
          state.procsDraft = JSON.parse(JSON.stringify(getProcedures()));
          api('list_admins').then((r) => { state.admins = r.admins || []; render(); }).catch(() => {});
        } else if (state.view === 'agenda') {
          loadGcalEventsForWeek();
        }
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });

    document.querySelectorAll('[data-jump-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = 'funnel';
        state.funnelMode = 'list';
        state.leadStageFilter = btn.getAttribute('data-jump-stage');
        render();
      });
    });

    document.querySelectorAll('[data-rem-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { state.reminderFilter = btn.getAttribute('data-rem-filter'); render(); });
    });

    document.getElementById('quickNewLeadBtn')?.addEventListener('click', openNewLeadModal);
    document.getElementById('newLeadBtn')?.addEventListener('click', openNewLeadModal);
    document.getElementById('quickNewPatientBtn')?.addEventListener('click', openNewPatientModal);
    document.getElementById('newPatientBtn')?.addEventListener('click', openNewPatientModal);
    document.getElementById('quickNewApptBtn')?.addEventListener('click', () => openNewApptModal());
    document.getElementById('newApptBtn')?.addEventListener('click', () => openNewApptModal());

    document.querySelectorAll('[data-new-appt-date]').forEach((btn) => {
      btn.addEventListener('click', () => openNewApptModal(btn.getAttribute('data-new-appt-date')));
    });

    document.getElementById('leadSearchInput')?.addEventListener('input', (e) => {
      state.leadSearch = e.target.value;
      const box = document.getElementById('funnelResults');
      if (box) { box.innerHTML = renderFunnelContent(); bindDynamicListEvents(); }
    });
    document.querySelectorAll('[data-funnel-mode]').forEach((b) => {
      b.addEventListener('click', () => { state.funnelMode = b.getAttribute('data-funnel-mode'); render(); });
    });
    document.querySelectorAll('[data-stage-filter]').forEach((b) => {
      b.addEventListener('click', () => { state.leadStageFilter = b.getAttribute('data-stage-filter'); render(); });
    });

    document.getElementById('patientSearchInput')?.addEventListener('input', (e) => {
      state.patientSearch = e.target.value;
      const wrap = document.getElementById('patientsTableWrap');
      if (wrap) { wrap.innerHTML = renderPatientsTable(); bindDynamicListEvents(); }
    });
    document.querySelectorAll('[data-pat-filter]').forEach((b) => {
      b.addEventListener('click', () => { state.patientFilter = b.getAttribute('data-pat-filter'); render(); });
    });

    // Agenda navigation
    document.getElementById('prevWeekBtn')?.addEventListener('click', () => { state.agendaBaseDate = addDaysIso(state.agendaBaseDate, -7); loadGcalEventsForWeek(); });
    document.getElementById('nextWeekBtn')?.addEventListener('click', () => { state.agendaBaseDate = addDaysIso(state.agendaBaseDate, 7); loadGcalEventsForWeek(); });
    document.getElementById('thisWeekBtn')?.addEventListener('click', () => { state.agendaBaseDate = todayIso(); loadGcalEventsForWeek(); });
    document.getElementById('syncGcalBtn')?.addEventListener('click', () => loadGcalEventsForWeek(true));
    document.querySelectorAll('[data-agenda-mode]').forEach((b) => {
      b.addEventListener('click', () => { state.agendaMode = b.getAttribute('data-agenda-mode'); render(); });
    });

    // Finance
    document.getElementById('finScopeSelect')?.addEventListener('change', (e) => { state.financeScope = e.target.value || 'month'; render(); });
    document.getElementById('finMonthInput')?.addEventListener('change', (e) => { state.financeMonth = e.target.value || todayIso().slice(0, 7); render(); });
    document.getElementById('exportLeadsBtn')?.addEventListener('click', () => {
      const rows = [['Nome', 'WhatsApp', 'Origem', 'Etapa', 'Procedimento', 'Valor', 'Follow-up']];
      getFilteredLeads().forEach((l) => rows.push([l.name, formatPhone(l.phone), l.source || '', getStageObj(l.stage).label, l.procedureName || '', String(l.value || 0), fmtDateBr(l.nextFollowUp)]));
      downloadCsv(`leads-hof-${todayIso()}.csv`, rows);
    });
    document.getElementById('exportPatientsBtn')?.addEventListener('click', () => {
      const rows = [['Nome', 'WhatsApp', 'Nascimento', 'Condição Especial', 'Alergias', 'Imagem']];
      (state.crm?.patients || []).forEach((p) => rows.push([p.name, formatPhone(p.phone), fmtDateBr(p.birthDate), p.specialConditions || '', p.allergies || '', p.imageConsent || '']));
      downloadCsv(`pacientes-hof-${todayIso()}.csv`, rows);
    });
    document.getElementById('exportFinanceBtn')?.addEventListener('click', () => {
      const scope = state.financeScope || 'month';
      const m = state.financeMonth || todayIso().slice(0, 7);
      const tag = scope === 'all' ? 'total' : (scope === 'year' ? m.slice(0, 4) : m);
      const rows = [['Data', 'Paciente', 'Procedimentos', 'Pagamento', 'Parcelas', 'Valor', 'Custo Insumo', 'Status']];
      getFilteredFinanceSessions().forEach((s) => {
        rows.push([fmtDateBr(s.date), s.patientName, (s.items || []).map((i) => i.procedureName).join(', '), s.paymentMethod, String(s.installments || 1), String(s.totalValue || 0), String(s.totalMaterialCost || 0), s.paymentStatus]);
      });
      downloadCsv(`financeiro-hof-${tag}.csv`, rows);
    });

    document.querySelectorAll('[data-copy-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(btn.getAttribute('data-copy-text') || '').then(() => showToast('Link copiado!'));
      });
    });

    bindDynamicListEvents();

    // Modal closers
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.getAttribute('data-close-modal');
        if (w === 'lead') state.leadModal = null;
        if (w === 'patient') state.patientModal = null;
        if (w === 'session') state.sessionModal = null;
        if (w === 'quote') state.quoteModal = null;
        if (w === 'appt') state.appointmentModal = null;
        if (w === 'admin') state.adminModal = null;
        if (w === 'inventoryItem') state.inventoryItemModal = null;
        if (w === 'inventoryMove') state.inventoryMoveModal = null;
        if (w === 'expense') state.expenseModal = null;
        render();
      });
    });

    // Lead Modal
    if (state.leadModal) {
      maskPhoneInput(document.getElementById('lPhone'));
      document.getElementById('lProc')?.addEventListener('change', (e) => {
        const pr = getProcedureById(e.target.value);
        document.getElementById('lValue').value = pr.price;
      });
      document.getElementById('deleteLeadBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('delete_lead', { id: state.leadModal.id });
          state.crm = r.crm; state.leadModal = null; showToast('Lead excluído.'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('convertLeadBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('convert_lead', { id: state.leadModal.id });
          state.crm = r.crm; state.leadModal = null;
          state.patientModal = JSON.parse(JSON.stringify(r.patient));
          state.patientTab = 'dados';
          showToast('Lead convertido em Ficha de Paciente!');
          render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('scheduleLeadBtn')?.addEventListener('click', () => {
        const l = state.leadModal;
        const proc = getProcedureById(l.procedureId);
        state.leadModal = null;
        state.appointmentModal = {
          patientId: l.convertedPatientId || '', leadId: l.id, patientName: l.name, phone: l.phone,
          type: 'avaliacao', procedureId: proc.id, procedureName: proc.name,
          date: todayIso(), startTime: '09:00', durationMin: proc.durationMin || 40, status: 'agendado', notes: l.notes || ''
        };
        render();
      });
      document.getElementById('addLeadNoteBtn')?.addEventListener('click', async () => {
        const text = document.getElementById('newLeadNoteInput')?.value.trim() || '';
        if (!text) return;
        try {
          const r = await api('add_lead_note', { id: state.leadModal.id, text });
          state.crm = r.crm;
          state.leadModal = JSON.parse(JSON.stringify((state.crm.leads || []).find((x) => x.id === state.leadModal.id)));
          showToast('Anotação registrada!'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('leadForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pr = getProcedureById(document.getElementById('lProc').value);
        try {
          const r = await api('save_lead', {
            id: state.leadModal.id || '',
            name: document.getElementById('lName').value.trim(),
            phone: document.getElementById('lPhone').value.trim(),
            instagram: document.getElementById('lInsta').value.trim(),
            source: document.getElementById('lSource').value,
            stage: document.getElementById('lStage').value,
            procedureId: pr.id, procedureName: pr.name,
            value: parseFloat(document.getElementById('lValue').value) || 0,
            nextFollowUp: document.getElementById('lFollowUp').value,
            notes: document.getElementById('lNotes').value.trim()
          });
          state.crm = r.crm; state.leadModal = null; showToast('Lead salvo!'); render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Patient Modal
    if (state.patientModal) {
      maskPhoneInput(document.getElementById('pPhone'));
      document.querySelectorAll('[data-ptab]').forEach((b) => {
        b.addEventListener('click', () => { state.patientTab = b.getAttribute('data-ptab'); render(); });
      });
      document.getElementById('copyAnamnesisBtn')?.addEventListener('click', () => {
        const url = HOF.buildPublicUrl('anamnese.html?t=' + encodeURIComponent(state.patientModal.anamnesisToken));
        navigator.clipboard.writeText(url).then(() => showToast('Link de Pré-Anamnese copiado!'));
      });
      document.getElementById('schedulePatientBtn')?.addEventListener('click', () => {
        const pt = state.patientModal;
        const proc = getProcedureById('');
        state.appointmentModal = {
          patientId: pt.id, leadId: '', patientName: pt.name, phone: pt.phone,
          type: 'procedimento', procedureId: proc.id, procedureName: proc.name,
          date: todayIso(), startTime: '09:00', durationMin: proc.durationMin || 60, status: 'agendado', notes: ''
        };
        render();
      });
      document.getElementById('deletePatientBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('delete_patient', { id: state.patientModal.id });
          state.crm = r.crm; state.patientModal = null; showToast('Ficha excluída.'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('addPatientNoteBtn')?.addEventListener('click', async () => {
        const text = document.getElementById('newPatientNoteInput')?.value.trim() || '';
        if (!text) return;
        try {
          const r = await api('add_patient_note', { id: state.patientModal.id, text });
          state.crm = r.crm;
          state.patientModal = JSON.parse(JSON.stringify(getPatientById(state.patientModal.id)));
          showToast('Anotação salva!'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('patientForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await api('save_patient', {
            id: state.patientModal.id || '',
            name: document.getElementById('pName').value.trim(),
            phone: document.getElementById('pPhone').value.trim(),
            birthDate: document.getElementById('pBirth').value,
            cpf: document.getElementById('pCpf').value.trim(),
            instagram: document.getElementById('pInsta').value.trim(),
            referredBy: document.getElementById('pRef').value.trim(),
            specialConditions: document.getElementById('pSpecial').value.trim(),
            allergies: document.getElementById('pAllergies').value.trim(),
            medications: document.getElementById('pMeds').value.trim(),
            imageConsent: document.getElementById('pConsent').value,
            notes: document.getElementById('pNotes').value.trim()
          });
          state.crm = r.crm;
          state.patientModal = JSON.parse(JSON.stringify(r.patient));
          showToast('Ficha da paciente salva!'); render();
        } catch (err) { showToast(err.message); }
      });

      document.getElementById('newSessionFromPatientBtn')?.addEventListener('click', () => openSessionModalForPatient(state.patientModal.id));
      document.querySelectorAll('[data-edit-session]').forEach((b) => {
        b.addEventListener('click', () => {
          const ses = (state.crm?.sessions || []).find((x) => x.id === b.getAttribute('data-edit-session'));
          if (ses) openSessionModalForPatient(state.patientModal.id, ses);
        });
      });
      document.querySelectorAll('[data-del-session]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const r = await api('delete_session', { id: b.getAttribute('data-del-session') });
            state.crm = r.crm; showToast('Atendimento removido.'); render();
          } catch (err) { showToast(err.message); }
        });
      });

      document.getElementById('cmpSelectA')?.addEventListener('change', (e) => { state.comparePhotoA = e.target.value; render(); });
      document.getElementById('cmpSelectB')?.addEventListener('change', (e) => { state.comparePhotoB = e.target.value; render(); });
      document.getElementById('photoUploadForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = document.getElementById('phFile')?.files?.[0];
        if (!file) return;
        const btn = document.getElementById('phSubmitBtn');
        btn.disabled = true; btn.textContent = 'Enviando...';
        try {
          const dataUrl = await compressImageToDataUrl(file);
          const r = await api('upload_photo', {
            patientId: state.patientModal.id,
            phase: document.getElementById('phPhase').value,
            date: document.getElementById('phDate').value,
            label: document.getElementById('phLabel').value.trim(),
            dataUrl
          });
          state.crm = r.crm; showToast('Foto adicionada!'); render();
        } catch (err) {
          showToast(err.message); btn.disabled = false; btn.textContent = 'Enviar Foto';
        }
      });
      document.querySelectorAll('[data-del-photo]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const r = await api('delete_photo', { id: b.getAttribute('data-del-photo') });
            state.crm = r.crm; showToast('Foto removida.'); render();
          } catch (err) { showToast(err.message); }
        });
      });

      document.getElementById('newQuoteFromPatientBtn')?.addEventListener('click', () => openQuoteModalForPatient(state.patientModal.id));
      document.querySelectorAll('[data-edit-quote]').forEach((b) => {
        b.addEventListener('click', () => {
          const q = (state.crm?.quotes || []).find((x) => x.id === b.getAttribute('data-edit-quote'));
          if (q) openQuoteModalForPatient(state.patientModal.id, q);
        });
      });
      document.querySelectorAll('[data-del-quote]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const r = await api('delete_quote', { id: b.getAttribute('data-del-quote') });
            state.crm = r.crm; showToast('Orçamento excluído.'); render();
          } catch (err) { showToast(err.message); }
        });
      });
      document.querySelectorAll('[data-approve-quote]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const r = await api('approve_quote', { id: b.getAttribute('data-approve-quote'), createSession: true });
            state.crm = r.crm; state.patientTab = 'atendimentos';
            showToast('Orçamento aprovado e registrado em Atendimentos!');
            render();
          } catch (err) { showToast(err.message); }
        });
      });
    }

    // Session Modal
    if (state.sessionModal) {
      const recalcSesPreview = () => {
        const sub = state.sessionModal.items.reduce((a, i) => a + (Number(i.price) || 0), 0);
        const cost = state.sessionModal.items.reduce((a, i) => a + (Number(i.materialCost) || 0), 0);
        const disc = parseFloat(document.getElementById('sesDiscount')?.value) || 0;
        const tot = Math.max(0, sub - disc);
        const tEl = document.getElementById('sesTotalPreview');
        const cEl = document.getElementById('sesCostPreview');
        const pEl = document.getElementById('sesProfitPreview');
        if (tEl) tEl.textContent = fmtMoney(tot);
        if (cEl) cEl.textContent = fmtMoney(cost);
        if (pEl) pEl.textContent = fmtMoney(tot - cost);
        if (document.getElementById('sesPayStatus')?.value === 'paid') {
          const pa = document.getElementById('sesPaidAmt');
          if (pa) pa.value = tot;
        }
      };
      document.querySelectorAll('[data-sitem-idx]').forEach((el) => {
        el.addEventListener('change', () => {
          const idx = Number(el.getAttribute('data-sitem-idx'));
          const f = el.getAttribute('data-sitem-field');
          const item = state.sessionModal.items[idx];
          if (!item) return;
          if (f === 'procedureId') {
            const pr = getProcedureById(el.value);
            item.procedureId = pr.id; item.procedureName = pr.name; item.price = pr.price; item.materialCost = pr.materialCost || 0;
            render();
            return;
          }
          if (f === 'inventoryId') {
            const invId = el.value;
            const inv = HOF.getInventoryItem ? HOF.getInventoryItem(invId) : null;
            item.inventoryId = invId;
            if (inv) {
              item.inventoryName = inv.name || '';
              item.inventoryUnit = inv.unit || 'un';
              if (!Number(item.inventoryQty)) item.inventoryQty = 1;
              if (!item.brand && inv.brand) item.brand = inv.brand;
              if (!item.lot && inv.lot) item.lot = inv.lot;
              if (Number(inv.unitCost) > 0) {
                item.materialCost = Number(((Number(inv.unitCost) || 0) * (Number(item.inventoryQty) || 1)).toFixed(2));
              }
            } else {
              item.inventoryName = '';
              item.inventoryUnit = '';
              item.inventoryQty = 0;
            }
            render();
            return;
          }
          if (f === 'inventoryQty') {
            item.inventoryQty = Math.max(0, parseFloat(el.value) || 0);
            if (item.inventoryId && HOF.getInventoryItem) {
              const inv = HOF.getInventoryItem(item.inventoryId);
              if (inv && Number(inv.unitCost) > 0) {
                item.materialCost = Number(((Number(inv.unitCost) || 0) * item.inventoryQty).toFixed(2));
                const costInput = document.querySelector(`[data-sitem-idx="${idx}"][data-sitem-field="materialCost"]`);
                if (costInput) costInput.value = item.materialCost;
              }
            }
            recalcSesPreview();
            return;
          }
          item[f] = (f === 'price' || f === 'materialCost') ? (parseFloat(el.value) || 0) : el.value;
          recalcSesPreview();
        });
      });
      document.getElementById('sesDiscount')?.addEventListener('input', recalcSesPreview);
      document.getElementById('addSesItemBtn')?.addEventListener('click', () => {
        const pr = getProcedureById('');
        state.sessionModal.items.push({ procedureId: pr.id, procedureName: pr.name, region: '', brand: '', lot: '', quantity: '', price: pr.price, materialCost: pr.materialCost || 0, inventoryId: '', inventoryName: '', inventoryQty: 0, inventoryUnit: '' });
        render();
      });
      document.querySelectorAll('[data-del-sitem]').forEach((b) => {
        b.addEventListener('click', () => {
          state.sessionModal.items.splice(Number(b.getAttribute('data-del-sitem')), 1);
          render();
        });
      });
      document.getElementById('sessionForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const disc = parseFloat(document.getElementById('sesDiscount').value) || 0;
        const sub = state.sessionModal.items.reduce((a, i) => a + (Number(i.price) || 0), 0);
        const total = Math.max(0, sub - disc);
        try {
          const r = await api('save_session', {
            id: state.sessionModal.id || '',
            patientId: state.sessionModal.patientId,
            date: document.getElementById('sesDate').value,
            items: state.sessionModal.items,
            discount: disc,
            totalValue: total,
            paymentMethod: document.getElementById('sesPayMethod').value,
            installments: parseInt(document.getElementById('sesInstallments').value, 10) || 1,
            paymentStatus: document.getElementById('sesPayStatus').value,
            paidAmount: parseFloat(document.getElementById('sesPaidAmt').value) || 0,
            paymentDetails: document.getElementById('sesPayDetails').value.trim(),
            specialConditionSnapshot: document.getElementById('sesSpec').value.trim(),
            postOpDate: document.getElementById('sesPostOp').value,
            reviewDate: document.getElementById('sesReview').value,
            maintenanceDate: document.getElementById('sesMaint').value,
            notes: document.getElementById('sesNotes').value.trim()
          });
          state.crm = r.crm; state.sessionModal = null;
          if (state.patientModal) state.patientTab = 'atendimentos';
          showToast(r.stockWarnings && r.stockWarnings.length ? r.stockWarnings[0] : 'Atendimento salvo!'); render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Quote Modal
    if (state.quoteModal) {
      const recalcQ = () => {
        const sub = state.quoteModal.items.reduce((a, i) => a + (Number(i.price) || 0), 0);
        const disc = parseFloat(document.getElementById('qDiscount')?.value) || 0;
        const tot = Math.max(0, sub - disc);
        const el = document.getElementById('qTotalPreview');
        if (el) el.textContent = fmtMoney(tot);
      };
      document.querySelectorAll('[data-qitem-idx]').forEach((el) => {
        el.addEventListener('change', () => {
          const idx = Number(el.getAttribute('data-qitem-idx'));
          const f = el.getAttribute('data-qitem-field');
          const it = state.quoteModal.items[idx];
          if (!it) return;
          if (f === 'procedureId') {
            const pr = getProcedureById(el.value);
            it.procedureId = pr.id; it.procedureName = pr.name; it.price = pr.price;
            render(); return;
          }
          it[f] = f === 'price' ? (parseFloat(el.value) || 0) : el.value;
          recalcQ();
        });
      });
      document.getElementById('qDiscount')?.addEventListener('input', recalcQ);
      document.getElementById('addQItemBtn')?.addEventListener('click', () => {
        const pr = getProcedureById('');
        state.quoteModal.items.push({ procedureId: pr.id, procedureName: pr.name, region: '', price: pr.price });
        render();
      });
      document.querySelectorAll('[data-del-qitem]').forEach((b) => {
        b.addEventListener('click', () => { state.quoteModal.items.splice(Number(b.getAttribute('data-del-qitem')), 1); render(); });
      });
      document.getElementById('quoteForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const disc = parseFloat(document.getElementById('qDiscount').value) || 0;
        const sub = state.quoteModal.items.reduce((a, i) => a + (Number(i.price) || 0), 0);
        try {
          const r = await api('save_quote', {
            id: state.quoteModal.id || '',
            patientId: state.quoteModal.patientId,
            title: document.getElementById('qTitle').value.trim(),
            validUntil: document.getElementById('qValid').value,
            items: state.quoteModal.items,
            discount: disc,
            totalValue: Math.max(0, sub - disc),
            cashPrice: parseFloat(document.getElementById('qCash').value) || 0,
            installmentPlan: document.getElementById('qInst').value.trim(),
            notes: document.getElementById('qNotes').value.trim()
          });
          state.crm = r.crm; state.quoteModal = null;
          if (state.patientModal) state.patientTab = 'orcamentos';
          showToast('Orçamento salvo!'); render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Appointment Modal
    if (state.appointmentModal) {
      maskPhoneInput(document.getElementById('apPhone'));
      document.getElementById('apPatientSel')?.addEventListener('change', (e) => {
        const pt = getPatientById(e.target.value);
        if (pt) {
          document.getElementById('apName').value = pt.name;
          document.getElementById('apPhone').value = formatPhone(pt.phone);
        }
      });
      document.getElementById('apProc')?.addEventListener('change', (e) => {
        if (!e.target.value) return;
        const pr = getProcedureById(e.target.value);
        document.getElementById('apDur').value = pr.durationMin || 60;
      });
      document.getElementById('deleteApptBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('delete_appointment', { id: state.appointmentModal.id });
          state.crm = r.crm; state.appointmentModal = null; showToast('Agendamento excluído.');
          if (state.view === 'agenda') loadGcalEventsForWeek(false);
          else render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('apptForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const procId = document.getElementById('apProc').value;
        const proc = procId ? getProcedureById(procId) : null;
        try {
          const r = await api('save_appointment', {
            id: state.appointmentModal.id || '',
            patientId: document.getElementById('apPatientSel').value,
            leadId: state.appointmentModal.leadId || '',
            googleEventId: state.appointmentModal.googleEventId || '',
            patientName: document.getElementById('apName').value.trim(),
            phone: document.getElementById('apPhone').value.trim(),
            type: document.getElementById('apType').value,
            procedureId: proc ? proc.id : '',
            procedureName: proc ? proc.name : '',
            status: document.getElementById('apStatus').value,
            date: document.getElementById('apDate').value,
            startTime: document.getElementById('apTime').value,
            durationMin: parseInt(document.getElementById('apDur').value, 10) || 60,
            notes: document.getElementById('apNotes').value.trim()
          });
          state.crm = r.crm; state.appointmentModal = null;
          const gcalOn = Boolean(state.crm?.settings?.googleCalendar?.connected);
          if (r.gcalSync?.synced) showToast('Salvo e atualizado no Google Agenda!');
          else if (gcalOn && r.gcalSync?.error) showToast('Salvo no CRM (erro Google: ' + r.gcalSync.error + ')');
          else showToast('Agendamento salvo!');
          if (state.view === 'agenda') loadGcalEventsForWeek(false);
          else render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Settings Events
    if (state.view === 'settings') {
      maskPhoneInput(document.getElementById('cfgPhone'));
      document.querySelectorAll('[data-proc-idx]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const idx = Number(inp.getAttribute('data-proc-idx'));
          const f = inp.getAttribute('data-proc-field');
          if (!state.procsDraft || !state.procsDraft[idx]) return;
          state.procsDraft[idx][f] = f === 'name' ? inp.value : (parseFloat(inp.value) || 0);
        });
      });
      document.getElementById('addProcRowBtn')?.addEventListener('click', () => {
        if (!state.procsDraft) state.procsDraft = JSON.parse(JSON.stringify(getProcedures()));
        state.procsDraft.push({ id: '', name: 'Novo Procedimento', price: 1000, materialCost: 250, reviewDays: 15, maintenanceDays: 180, durationMin: 60 });
        render();
      });
      document.querySelectorAll('[data-del-proc]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = Number(b.getAttribute('data-del-proc'));
          if (state.procsDraft && state.procsDraft.length > 1) { state.procsDraft.splice(idx, 1); render(); }
        });
      });
      document.getElementById('settingsForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await api('save_settings', {
            brandName: document.getElementById('cfgBrand').value.trim(),
            brandSubtitle: document.getElementById('cfgSub').value.trim(),
            clinicCro: document.getElementById('cfgCro').value.trim(),
            clinicPhone: normalizePhoneDigits(document.getElementById('cfgPhone').value),
            clinicAddress: document.getElementById('cfgAddr').value.trim(),
            procedures: state.procsDraft || getProcedures(),
            reminderConfig: {
              postOpDays: parseInt(document.getElementById('rcPostOp').value, 10) || 0,
              reviewAdvanceDays: parseInt(document.getElementById('rcReview').value, 10) || 0,
              reactivationAdvanceDays: parseInt(document.getElementById('rcReact').value, 10) || 0
            },
            templates: {
              leadFollowup: document.getElementById('tplLeadFollowup').value,
              appointmentConfirm: document.getElementById('tplAppointmentConfirm').value,
              postOpCheck: document.getElementById('tplPostOpCheck').value,
              reviewReminder: document.getElementById('tplReviewReminder').value,
              reactivationReminder: document.getElementById('tplReactivationReminder').value,
              anamnesisInvite: document.getElementById('tplAnamnesisInvite').value,
              quoteSend: document.getElementById('tplQuoteSend').value,
              birthdayWish: document.getElementById('tplBirthdayWish').value
            }
          });
          state.crm = r.crm; state.procsDraft = JSON.parse(JSON.stringify(getProcedures()));
          showToast('Configurações salvas!'); render();
        } catch (err) { showToast(err.message); }
      });

      document.getElementById('gcalSettingsForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await api('save_settings', {
            googleCalendar: {
              clientId: document.getElementById('gClientId').value.trim(),
              clientSecret: document.getElementById('gClientSecret').value.trim(),
              calendarId: document.getElementById('gCalId').value.trim() || 'primary'
            }
          });
          state.crm = r.crm; showToast('Credenciais Google salvas!'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('connectGoogleBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('google_auth_url');
          window.location.href = r.url;
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('disconnectGoogleBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('google_disconnect', {});
          state.crm = r.crm; showToast('Google Agenda desconectado.'); render();
        } catch (err) { showToast(err.message); }
      });
      document.getElementById('pushAllGcalBtn')?.addEventListener('click', async () => {
        try {
          const r = await api('sync_all_appointments_gcal', {});
          state.crm = r.crm; showToast(`${r.syncedCount} agendamento(s) enviado(s) ao Google Agenda!`); render();
        } catch (err) { showToast(err.message); }
      });

      document.getElementById('newAdminBtn')?.addEventListener('click', () => { state.adminModal = { name: '', username: '', phone: '', active: true }; render(); });
      document.querySelectorAll('[data-edit-admin]').forEach((b) => {
        b.addEventListener('click', () => {
          const a = state.admins.find((x) => x.id === b.getAttribute('data-edit-admin'));
          if (a) { state.adminModal = Object.assign({}, a); render(); }
        });
      });
      document.querySelectorAll('[data-del-admin]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const r = await api('delete_admin', { id: b.getAttribute('data-del-admin') });
            state.admins = r.admins || []; showToast('Acesso removido.'); render();
          } catch (err) { showToast(err.message); }
        });
      });
      document.getElementById('changePassForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const p1 = document.getElementById('newMyPass1').value;
        const p2 = document.getElementById('newMyPass2').value;
        if (p1 !== p2) { showToast('As senhas não conferem.'); return; }
        try {
          await api('change_password', { newPassword: p1 });
          document.getElementById('newMyPass1').value = '';
          document.getElementById('newMyPass2').value = '';
          showToast('Senha atualizada!');
        } catch (err) { showToast(err.message); }
      });
    }

    if (state.adminModal) {
      maskPhoneInput(document.getElementById('aPhone'));
      document.getElementById('adminForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await api('save_admin', {
            id: state.adminModal.id || '',
            name: document.getElementById('aName').value.trim(),
            username: document.getElementById('aUser').value.trim(),
            phone: document.getElementById('aPhone').value.trim(),
            password: document.getElementById('aPass').value,
            active: document.getElementById('aActive').value === '1'
          });
          state.admins = r.admins || []; state.adminModal = null; showToast('Acesso salvo!'); render();
        } catch (err) { showToast(err.message); }
      });
    }

    if (HOF.bindInventoryFinanceEvents) HOF.bindInventoryFinanceEvents();
  }

  // Boot
  (async function init() {
    const params = new URLSearchParams(window.location.search);
    const gcalStatus = params.get('gcal');
    const gcalMsg = params.get('msg');

    try {
      const res = await api('me');
      if (res.authenticated) {
        state.user = res.user;
        state.crm = res.crm;
        if (gcalStatus === 'connected') {
          state.view = 'settings';
          setTimeout(() => showToast('Google Agenda conectado com sucesso!'), 200);
          window.history.replaceState({}, '', window.location.pathname);
        } else if (gcalStatus === 'error') {
          state.view = 'settings';
          setTimeout(() => showToast(gcalMsg || 'Erro ao conectar Google Agenda.'), 200);
          window.history.replaceState({}, '', window.location.pathname);
        }
      }
    } catch (e) {
      // show login
    } finally {
      state.loading = false;
      render();
    }
  })();
})();
