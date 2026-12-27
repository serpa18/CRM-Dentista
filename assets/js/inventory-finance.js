(function () {
  'use strict';

  const HOF = (window.HOF = window.HOF || {});

  HOF.INV_CATEGORIES = [
    { id: 'toxina', label: 'Toxina Botulínica' },
    { id: 'preenchedor', label: 'Preenchedor / Ác. Hialurônico' },
    { id: 'bioestimulador', label: 'Bioestimulador' },
    { id: 'fios', label: 'Fios de PDO' },
    { id: 'skinbooster', label: 'Skinbooster / Mesoterapia' },
    { id: 'anestesico', label: 'Anestésico' },
    { id: 'descartaveis', label: 'Descartáveis / Agulhas / Cânulas' },
    { id: 'outros', label: 'Outros Insumos' }
  ];

  HOF.INV_UNITS = ['un', 'seringa', 'frasco', 'ampola', 'cx', 'ml', 'U'];

  HOF.EXP_CATEGORIES = {
    clinica: [
      { id: 'insumos', label: 'Insumos e Materiais' },
      { id: 'aluguel', label: 'Aluguel e Condomínio' },
      { id: 'energia_agua_net', label: 'Energia, Água e Internet' },
      { id: 'equipamentos', label: 'Equipamentos e Manutenção' },
      { id: 'marketing', label: 'Marketing e Tráfego' },
      { id: 'equipe', label: 'Equipe / Secretária / Terceiros' },
      { id: 'impostos_cro', label: 'Impostos, Contador e CRO' },
      { id: 'softwares', label: 'Sistemas e Assinaturas' },
      { id: 'outros_clinica', label: 'Outros do Consultório' }
    ],
    pessoal: [
      { id: 'moradia', label: 'Moradia e Contas de Casa' },
      { id: 'alimentacao', label: 'Mercado e Alimentação' },
      { id: 'transporte', label: 'Combustível e Transporte' },
      { id: 'lazer', label: 'Lazer, Viagens e Restaurantes' },
      { id: 'saude_beleza', label: 'Saúde, Academia e Beleza' },
      { id: 'educacao', label: 'Cursos e Especializações' },
      { id: 'cartao_assinaturas', label: 'Cartão e Assinaturas' },
      { id: 'investimentos', label: 'Reserva e Investimentos' },
      { id: 'outros_pessoal', label: 'Outros Pessoais' }
    ]
  };

  function invCatLabel(id) {
    return (HOF.INV_CATEGORIES.find((c) => c.id === id) || { label: id || 'Insumo' }).label;
  }

  function expCatLabel(scope, id) {
    const all = [...(HOF.EXP_CATEGORIES.clinica || []), ...(HOF.EXP_CATEGORIES.pessoal || [])];
    const scopeList = HOF.EXP_CATEGORIES[scope] || all;
    return (scopeList.find((c) => c.id === id) || all.find((c) => c.id === id) || { label: id || 'Geral' }).label;
  }

  function payLabel(id) {
    return (HOF.PAY_METHODS.find((m) => m.id === id) || { label: id || 'Pix' }).label;
  }

  function fmtQty(q) {
    const n = Number(q) || 0;
    return Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  }

  HOF.getInventoryItem = function (id) {
    return (HOF.state.crm?.inventory || []).find((it) => it.id === id) || null;
  };

  HOF.getInventoryAlerts = function () {
    const inv = HOF.state.crm?.inventory || [];
    const alerts = [];
    inv.forEach((it) => {
      const qty = Number(it.quantity) || 0;
      const minQty = Number(it.minQty) || 0;
      const expDiff = it.expiryDate ? HOF.diffDaysFromToday(it.expiryDate) : null;

      if (qty <= 0) {
        alerts.push({ item: it, kind: 'zero', badge: 'danger', label: 'Sem estoque', detail: `0 ${it.unit || 'un'}` });
      } else if (minQty > 0 && qty <= minQty) {
        alerts.push({ item: it, kind: 'low', badge: 'warn', label: 'Estoque baixo', detail: `${fmtQty(qty)} / mín ${fmtQty(minQty)} ${it.unit || 'un'}` });
      }

      if (expDiff !== null && expDiff < 0) {
        alerts.push({ item: it, kind: 'expired', badge: 'danger', label: 'Vencido', detail: `Venceu em ${HOF.fmtDateBr(it.expiryDate)}` });
      } else if (expDiff !== null && expDiff <= 30) {
        alerts.push({ item: it, kind: 'expiring', badge: 'warn', label: expDiff === 0 ? 'Vence hoje' : `Vence em ${expDiff}d`, detail: `Val. ${HOF.fmtDateBr(it.expiryDate)}` });
      }
    });
    return alerts;
  };

  HOF.getPeriodExpenses = function (periodScope = null, periodMonth = null) {
    const scope = periodScope || HOF.state.financeScope || 'month';
    const month = periodMonth || HOF.state.financeMonth || HOF.todayIso().slice(0, 7);
    const year = month.slice(0, 4);
    const all = HOF.state.crm?.expenses || [];
    return all.filter((ex) => {
      const refDate = ex.dueDate || ex.date || '';
      if (scope === 'all') return true;
      if (scope === 'year') return refDate.startsWith(year);
      return refDate.startsWith(month);
    });
  };

  HOF.getFilteredExpenses = function () {
    const list = HOF.getPeriodExpenses();
    const scFilter = HOF.state.expenseScopeFilter || 'all';
    const stFilter = HOF.state.expenseStatusFilter || 'all';
    const catFilter = HOF.state.expenseCategoryFilter || 'all';
    const q = (HOF.state.expenseSearch || '').trim().toLowerCase();

    return list
      .filter((ex) => {
        if (scFilter !== 'all' && ex.scope !== scFilter) return false;
        if (stFilter !== 'all' && ex.status !== stFilter) return false;
        if (catFilter !== 'all' && ex.category !== catFilter) return false;
        if (q) {
          const hay = `${ex.title || ''} ${ex.supplier || ''} ${ex.notes || ''} ${expCatLabel(ex.scope, ex.category)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.dueDate || b.date || '').localeCompare(a.dueDate || a.date || ''));
  };

  HOF.getUpcomingBills = function () {
    return (HOF.state.crm?.expenses || [])
      .filter((ex) => ex.status === 'pendente')
      .map((ex) => ({
        expense: ex,
        diff: HOF.diffDaysFromToday(ex.dueDate || ex.date)
      }))
      .sort((a, b) => (a.expense.dueDate || a.expense.date || '').localeCompare(b.expense.dueDate || b.expense.date || ''));
  };

  HOF.renderTodayExtras = function () {
    const esc = HOF.esc;
    const stockAlerts = HOF.getInventoryAlerts();
    const pendingBills = HOF.getUpcomingBills().filter((b) => b.diff === null || b.diff <= 7);

    if (!stockAlerts.length && !pendingBills.length) {
      return '';
    }

    return `
      <div class="two-col" style="margin-top:16px;">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Alertas de Estoque</h2>
            <button type="button" class="btn-secondary sm" data-nav="inventory">Abrir Estoque</button>
          </div>
          ${!stockAlerts.length ? '<div class="empty-box">Todos os insumos estão dentro do nível ideal.</div>' : `
            <div class="alert-list">
              ${stockAlerts.slice(0, 6).map((al) => `
                <div class="alert-item">
                  <div class="alert-main">
                    <div class="alert-name">${esc(al.item.name)}</div>
                    <div class="alert-meta">
                      <span class="badge ${al.badge}">${esc(al.label)}</span>
                      <span>${esc(al.detail)}</span>
                    </div>
                  </div>
                  <div class="alert-actions">
                    <button type="button" class="btn-secondary sm" data-open-inv-move="${esc(al.item.id)}" data-move-type="entrada">+ Repor</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Contas a Pagar</h2>
            <button type="button" class="btn-secondary sm" id="todayGoExpensesBtn">Ver Gastos</button>
          </div>
          ${!pendingBills.length ? '<div class="empty-box">Nenhuma conta pendente nos próximos 7 dias.</div>' : `
            <div class="alert-list">
              ${pendingBills.slice(0, 6).map((b) => {
                const ex = b.expense;
                const dueLbl = b.diff === null
                  ? HOF.fmtDateBr(ex.dueDate || ex.date)
                  : (b.diff < 0 ? `Atrasada ${Math.abs(b.diff)}d` : (b.diff === 0 ? 'Vence hoje' : `Vence em ${b.diff}d`));
                const badge = (b.diff !== null && b.diff < 0) ? 'danger' : 'warn';
                return `
                  <div class="alert-item">
                    <div class="alert-main">
                      <div class="alert-name">${esc(ex.title)}</div>
                      <div class="alert-meta">
                        <span class="badge ${badge}">${esc(dueLbl)}</span>
                        <span class="badge ${ex.scope === 'pessoal' ? 'info' : 'accent'}">${ex.scope === 'pessoal' ? 'Pessoal' : 'Consultório'}</span>
                        <strong>${esc(HOF.fmtMoney(ex.amount))}</strong>
                      </div>
                    </div>
                    <div class="alert-actions">
                      <button type="button" class="btn-secondary sm" data-toggle-expense="${esc(ex.id)}">Marcar Pago</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    `;
  };

  HOF.renderInventoryView = function () {
    const esc = HOF.esc;
    const state = HOF.state;
    const allItems = state.crm?.inventory || [];
    const movements = state.crm?.inventoryMovements || [];
    const filter = state.invFilter || 'all';
    const catFilter = state.invCatFilter || 'all';
    const q = (state.invSearch || '').trim().toLowerCase();

    const lowCount = allItems.filter((it) => {
      const qty = Number(it.quantity) || 0;
      const minQty = Number(it.minQty) || 0;
      return qty <= 0 || (minQty > 0 && qty <= minQty);
    }).length;

    const expCount = allItems.filter((it) => {
      const d = it.expiryDate ? HOF.diffDaysFromToday(it.expiryDate) : null;
      return d !== null && d <= 30;
    }).length;

    const totalValue = allItems.reduce((a, it) => a + (Number(it.quantity) || 0) * (Number(it.unitCost) || 0), 0);

    const filtered = allItems.filter((it) => {
      const qty = Number(it.quantity) || 0;
      const minQty = Number(it.minQty) || 0;
      const d = it.expiryDate ? HOF.diffDaysFromToday(it.expiryDate) : null;
      if (filter === 'low' && !(qty <= 0 || (minQty > 0 && qty <= minQty))) return false;
      if (filter === 'expiring' && !(d !== null && d <= 30)) return false;
      if (catFilter !== 'all' && it.category !== catFilter) return false;
      if (q) {
        const hay = `${it.name || ''} ${it.brand || ''} ${it.lot || ''} ${it.supplier || ''} ${invCatLabel(it.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Insumos & Materiais</div>
            <h1 class="page-h1">Controle de Estoque</h1>
            <p class="page-sub">Cadastre produtos, acompanhe lotes/validade e dê baixa automática ao registrar atendimentos.</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn-secondary" id="exportInventoryBtn">${HOF.ICONS.download}<span>Exportar CSV</span></button>
            <button type="button" class="btn-primary" id="newInventoryBtn">${HOF.ICONS.plus}<span>Novo Produto</span></button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight">
            <div class="kpi-label">Produtos Cadastrados</div>
            <div class="kpi-val">${allItems.length}</div>
            <div class="kpi-sub">Itens ativos no consultório</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Valor em Estoque</div>
            <div class="kpi-val">${esc(HOF.fmtMoney(totalValue))}</div>
            <div class="kpi-sub">Capital imobilizado em insumos</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Estoque Baixo / Zero</div>
            <div class="kpi-val" style="color:${lowCount ? 'var(--danger)' : 'var(--ok)'};">${lowCount}</div>
            <div class="kpi-sub">${lowCount ? 'Reposição recomendada' : 'Saldos regulares'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Validade &le; 30 dias</div>
            <div class="kpi-val" style="color:${expCount ? 'var(--warn)' : 'var(--ok)'};">${expCount}</div>
            <div class="kpi-sub">${expCount ? 'Conferir lote / validade' : 'Sem vencimentos próximos'}</div>
          </div>
        </div>

        <div class="toolbar">
          <div class="search-box">
            <input class="form-input" id="invSearchInput" value="${esc(state.invSearch || '')}" placeholder="Buscar por nome, marca, lote ou fornecedor...">
          </div>
          <select class="form-select" id="invCatFilterSelect" style="width:auto;">
            <option value="all">Todas as categorias</option>
            ${HOF.INV_CATEGORIES.map((c) => `<option value="${c.id}" ${catFilter === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
          </select>
          <div class="filter-pills">
            ${[
              { id: 'all', lbl: `Todos (${allItems.length})` },
              { id: 'low', lbl: `Baixo / Zero (${lowCount})` },
              { id: 'expiring', lbl: `Vencimento (${expCount})` }
            ].map((f) => `<button type="button" class="filter-pill ${filter === f.id ? 'active' : ''}" data-inv-filter="${f.id}">${esc(f.lbl)}</button>`).join('')}
          </div>
        </div>

        <div class="table-panel" style="margin-bottom:18px;">
          ${!filtered.length ? '<div class="empty-box">Nenhum produto cadastrado neste filtro. Clique em <strong>+ Novo Produto</strong> para começar.</div>' : `
            <table class="data-table responsive">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Lote / Validade</th>
                  <th>Saldo Atual</th>
                  <th>Custo Unit.</th>
                  <th>Total</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((it) => {
                  const qty = Number(it.quantity) || 0;
                  const minQty = Number(it.minQty) || 0;
                  const uCost = Number(it.unitCost) || 0;
                  const stockBadge = qty <= 0 ? 'danger' : (minQty > 0 && qty <= minQty ? 'warn' : 'ok');
                  const expDiff = it.expiryDate ? HOF.diffDaysFromToday(it.expiryDate) : null;
                  const expBadge = expDiff === null ? '' : (expDiff < 0 ? `<span class="badge danger">Vencido (${HOF.fmtDateBr(it.expiryDate)})</span>` : (expDiff <= 30 ? `<span class="badge warn">Vence em ${expDiff}d</span>` : `<span>${HOF.fmtDateBr(it.expiryDate)}</span>`));
                  return `
                    <tr>
                      <td data-label="Produto">
                        <strong>${esc(it.name)}</strong>
                        <div style="font-size:0.78rem;color:var(--muted);">
                          ${esc(invCatLabel(it.category))}${it.brand ? ` · ${esc(it.brand)}` : ''}
                        </div>
                      </td>
                      <td data-label="Lote / Validade">
                        ${it.lot ? `<div>Lote: <strong>${esc(it.lot)}</strong></div>` : '<span style="color:var(--muted);">Sem lote</span>'}
                        <div style="font-size:0.78rem;margin-top:2px;">${expBadge || '—'}</div>
                      </td>
                      <td data-label="Saldo Atual">
                        <span class="badge ${stockBadge}">${esc(fmtQty(qty))} ${esc(it.unit || 'un')}</span>
                        ${minQty > 0 ? `<div style="font-size:0.74rem;color:var(--muted);margin-top:2px;">Mín: ${esc(fmtQty(minQty))} ${esc(it.unit || 'un')}</div>` : ''}
                      </td>
                      <td data-label="Custo Unit.">${esc(HOF.fmtMoney(uCost))}</td>
                      <td data-label="Total"><strong>${esc(HOF.fmtMoney(qty * uCost))}</strong></td>
                      <td data-label="Ações">
                        <div class="row-actions">
                          <button type="button" class="btn-secondary sm" data-open-inv-move="${esc(it.id)}" data-move-type="entrada">+ Entrada</button>
                          <button type="button" class="btn-secondary sm" data-open-inv-move="${esc(it.id)}" data-move-type="saida">- Saída</button>
                          <button type="button" class="btn-secondary sm" data-edit-inv="${esc(it.id)}">Editar</button>
                          <button type="button" class="btn-danger sm" data-del-inv="${esc(it.id)}">Excluir</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>

        <div class="table-panel">
          <div class="panel-head" style="padding-top:12px;">
            <h2 class="panel-title">Últimas Movimentações</h2>
            <span class="badge muted">${movements.length} registro(s)</span>
          </div>
          ${!movements.length ? '<div class="empty-box">Nenhuma movimentação registrada ainda.</div>' : `
            <table class="data-table responsive">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Produto</th>
                  <th>Tipo</th>
                  <th>Qtd</th>
                  <th>Saldo Após</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                ${movements.slice(0, 20).map((m) => {
                  const typeMap = {
                    entrada: { lbl: '+ Entrada', cls: 'ok' },
                    saida: { lbl: '- Saída manual', cls: 'warn' },
                    ajuste: { lbl: 'Ajuste', cls: 'info' },
                    atendimento_saida: { lbl: '- Atendimento', cls: 'rose' },
                    atendimento_ajuste_saida: { lbl: '- Ajuste atend.', cls: 'rose' },
                    atendimento_estorno: { lbl: '+ Estorno atend.', cls: 'ok' }
                  };
                  const tm = typeMap[m.type] || { lbl: m.type || 'Mov.', cls: 'muted' };
                  const deltaStr = Number(m.deltaQty) > 0 ? `+${fmtQty(m.deltaQty)}` : fmtQty(m.deltaQty);
                  return `
                    <tr>
                      <td data-label="Data/Hora">${esc(HOF.fmtDateTimeBr(m.at))}</td>
                      <td data-label="Produto"><strong>${esc(m.inventoryName)}</strong></td>
                      <td data-label="Tipo"><span class="badge ${tm.cls}">${esc(tm.lbl)}</span></td>
                      <td data-label="Qtd"><strong>${esc(deltaStr)}</strong></td>
                      <td data-label="Saldo Após">${esc(fmtQty(m.balanceAfter))}</td>
                      <td data-label="Observação">${esc(m.note || '')}${m.by ? ` <span style="color:var(--muted);font-size:0.75rem;">(${esc(m.by)})</span>` : ''}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  };

  HOF.renderInventoryItemModal = function () {
    const it = HOF.state.inventoryItemModal;
    if (!it) return '';
    const esc = HOF.esc;
    const isNew = !it.id;
    const procs = HOF.getProcedures();

    return `
      <div class="modal-backdrop">
        <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="Produto em Estoque">
          <div class="modal-head">
            <h2 class="modal-title">${isNew ? 'Novo Produto em Estoque' : `Editar Produto · ${esc(it.name)}`}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="inventoryItem">Fechar</button>
          </div>
          <form id="inventoryItemForm">
            <div class="form-grid-3">
              <div class="form-group">
                <label for="invName">Produto / Insumo *</label>
                <input class="form-input" id="invName" required value="${esc(it.name || '')}" placeholder="Ex: Toxina Botulínica 100U">
              </div>
              <div class="form-group">
                <label for="invCategory">Categoria</label>
                <select class="form-select" id="invCategory">
                  ${HOF.INV_CATEGORIES.map((c) => `<option value="${c.id}" ${it.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="invBrand">Marca / Laboratório</label>
                <input class="form-input" id="invBrand" value="${esc(it.brand || '')}" placeholder="Ex: Dysport, Botox, Rennova">
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label for="invUnit">Unidade de Controle</label>
                <select class="form-select" id="invUnit">
                  ${HOF.INV_UNITS.map((u) => `<option value="${u}" ${(it.unit || 'un') === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="invQty">Quantidade Atual</label>
                <input class="form-input" id="invQty" type="number" min="0" step="0.01" value="${esc(it.quantity ?? 0)}">
              </div>
              <div class="form-group">
                <label for="invMinQty">Estoque Mínimo (Alerta)</label>
                <input class="form-input" id="invMinQty" type="number" min="0" step="0.01" value="${esc(it.minQty ?? 2)}">
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label for="invUnitCost">Custo Unitário (R$)</label>
                <input class="form-input" id="invUnitCost" type="number" min="0" step="0.01" value="${esc(it.unitCost ?? 0)}">
              </div>
              <div class="form-group">
                <label for="invLot">Lote</label>
                <input class="form-input" id="invLot" value="${esc(it.lot || '')}" placeholder="Ex: L2026-A">
              </div>
              <div class="form-group">
                <label for="invExpiry">Validade</label>
                <input class="form-input" id="invExpiry" type="date" value="${esc(it.expiryDate || '')}">
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="invSupplier">Fornecedor / Distribuidora</label>
                <input class="form-input" id="invSupplier" value="${esc(it.supplier || '')}" placeholder="Ex: Galderma, Allergan, Dental">
              </div>
              <div class="form-group">
                <label for="invProcId">Procedimento Vinculado (opcional)</label>
                <select class="form-select" id="invProcId">
                  <option value="">Nenhum / Uso geral</option>
                  ${procs.map((p) => `<option value="${esc(p.id)}" ${it.procedureId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="invNotes">Observações</label>
              <textarea class="form-textarea" id="invNotes" placeholder="Armazenamento, diluição, observações...">${esc(it.notes || '')}</textarea>
            </div>

            ${isNew ? `
              <div class="panel" style="padding:12px 14px;background:var(--bg);margin-bottom:12px;">
                <label class="checkbox-row">
                  <input type="checkbox" id="invCreateExpense">
                  <span><strong>Lançar compra automaticamente no Controle de Gastos</strong> (Consultório &middot; Insumos)</span>
                </label>
                <div id="invExpenseFields" style="display:none;margin-top:10px;">
                  <div class="form-grid-3">
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="invExpDate">Data da Compra</label>
                      <input class="form-input" id="invExpDate" type="date" value="${esc(HOF.todayIso())}">
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="invExpMethod">Pagamento</label>
                      <select class="form-select" id="invExpMethod">
                        ${HOF.PAY_METHODS.map((m) => `<option value="${m.id}">${esc(m.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="invExpStatus">Status</label>
                      <select class="form-select" id="invExpStatus">
                        <option value="pago">Pago</option>
                        <option value="pendente">A Pagar</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ` : ''}

            <div class="modal-foot">
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="inventoryItem">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar Produto</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.renderInventoryMoveModal = function () {
    const mv = HOF.state.inventoryMoveModal;
    if (!mv) return '';
    const it = HOF.getInventoryItem(mv.id);
    if (!it) return '';
    const esc = HOF.esc;
    const type = mv.type || 'entrada';

    return `
      <div class="modal-backdrop">
        <div class="modal-box" style="max-width:560px;" role="dialog" aria-modal="true" aria-label="Movimentar Estoque">
          <div class="modal-head">
            <h2 class="modal-title">Movimentar Estoque · ${esc(it.name)}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="inventoryMove">Fechar</button>
          </div>
          <form id="inventoryMoveForm">
            <div style="margin-bottom:12px;padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:0.84rem;color:var(--muted);">Saldo atual em estoque:</span>
              <strong>${esc(fmtQty(it.quantity))} ${esc(it.unit || 'un')}</strong>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="mvType">Tipo de Movimentação</label>
                <select class="form-select" id="mvType">
                  <option value="entrada" ${type === 'entrada' ? 'selected' : ''}>+ Entrada (Reposição)</option>
                  <option value="saida" ${type === 'saida' ? 'selected' : ''}>- Saída Manual / Perda</option>
                  <option value="ajuste" ${type === 'ajuste' ? 'selected' : ''}>Ajuste Direto (Novo Saldo)</option>
                </select>
              </div>
              <div class="form-group">
                <label for="mvQty">${type === 'ajuste' ? `Novo Saldo (${esc(it.unit || 'un')})` : `Quantidade (${esc(it.unit || 'un')})`}</label>
                <input class="form-input" id="mvQty" type="number" min="${type === 'ajuste' ? '0' : '0.01'}" step="0.01" required value="${esc(mv.quantity || 1)}">
              </div>
            </div>

            <div id="mvEntradaExtra" style="${type === 'entrada' ? '' : 'display:none;'}">
              <div class="form-grid-3">
                <div class="form-group">
                  <label for="mvUnitCost">Custo Unitário (R$)</label>
                  <input class="form-input" id="mvUnitCost" type="number" min="0" step="0.01" value="${esc(it.unitCost || 0)}">
                </div>
                <div class="form-group">
                  <label for="mvLot">Novo Lote (opcional)</label>
                  <input class="form-input" id="mvLot" value="${esc(it.lot || '')}">
                </div>
                <div class="form-group">
                  <label for="mvExpiry">Validade (opcional)</label>
                  <input class="form-input" id="mvExpiry" type="date" value="${esc(it.expiryDate || '')}">
                </div>
              </div>

              <div class="panel" style="padding:12px 14px;background:var(--bg);margin-bottom:12px;">
                <label class="checkbox-row">
                  <input type="checkbox" id="mvCreateExpense">
                  <span><strong>Registrar compra no Controle de Gastos</strong> (Consultório &middot; Insumos)</span>
                </label>
                <div id="mvExpenseFields" style="display:none;margin-top:10px;">
                  <div class="form-grid-3">
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="mvExpDate">Data</label>
                      <input class="form-input" id="mvExpDate" type="date" value="${esc(HOF.todayIso())}">
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="mvExpMethod">Pagamento</label>
                      <select class="form-select" id="mvExpMethod">
                        ${HOF.PAY_METHODS.map((m) => `<option value="${m.id}">${esc(m.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label for="mvExpStatus">Status</label>
                      <select class="form-select" id="mvExpStatus">
                        <option value="pago">Pago</option>
                        <option value="pendente">A Pagar</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="mvNote">Observação / Motivo</label>
              <input class="form-input" id="mvNote" placeholder="Ex: Nota fiscal #1234, ampola aberta, balanço mensal...">
            </div>

            <div class="modal-foot">
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="inventoryMove">Cancelar</button>
                <button type="submit" class="btn-primary">Confirmar Movimentação</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.renderFinanceViewV2 = function () {
    const esc = HOF.esc;
    const state = HOF.state;
    const month = state.financeMonth || HOF.todayIso().slice(0, 7);
    const scope = state.financeScope || 'month';
    const year = month.slice(0, 4);
    const tab = state.financeTab || 'overview'; // overview | expenses | revenues
    const scopeText = scope === 'all' ? 'no total' : (scope === 'year' ? `em ${year}` : 'no mês');

    const sessions = HOF.getFilteredFinanceSessions();
    const periodExpenses = HOF.getPeriodExpenses();
    const filteredExpenses = HOF.getFilteredExpenses();

    // Revenue stats
    const gross = sessions.reduce((a, s) => a + (Number(s.totalValue) || 0), 0);
    const matCost = sessions.reduce((a, s) => a + (Number(s.totalMaterialCost) || 0), 0);
    const grossProfit = gross - matCost;
    const margin = gross > 0 ? Math.round((grossProfit / gross) * 100) : 0;
    const pendingReceivables = sessions.reduce((a, s) => a + Math.max(0, (Number(s.totalValue) || 0) - (Number(s.paidAmount) || 0)), 0);

    // Expense stats
    const clinicExpList = periodExpenses.filter((e) => e.scope !== 'pessoal');
    const personalExpList = periodExpenses.filter((e) => e.scope === 'pessoal');
    const clinicExpTotal = clinicExpList.reduce((a, e) => a + (Number(e.amount) || 0), 0);
    const personalExpTotal = personalExpList.reduce((a, e) => a + (Number(e.amount) || 0), 0);
    const allExpTotal = clinicExpTotal + personalExpTotal;
    const billsPendingTotal = periodExpenses.filter((e) => e.status === 'pendente').reduce((a, e) => a + (Number(e.amount) || 0), 0);
    const clinicResult = gross - clinicExpTotal;
    const netFreeBalance = gross - allExpTotal;

    const byCat = {};
    periodExpenses.forEach((e) => {
      const k = `${e.scope || 'clinica'}:${e.category || 'outros'}`;
      if (!byCat[k]) {
        byCat[k] = {
          scope: e.scope || 'clinica',
          label: expCatLabel(e.scope || 'clinica', e.category),
          val: 0,
          count: 0
        };
      }
      byCat[k].val += Number(e.amount) || 0;
      byCat[k].count += 1;
    });
    const catRows = Object.values(byCat).sort((a, b) => b.val - a.val);
    const maxCatVal = Math.max(1, ...catRows.map((x) => x.val));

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

    const expScopeFilter = state.expenseScopeFilter || 'all';
    const expStatusFilter = state.expenseStatusFilter || 'all';
    const expCatFilter = state.expenseCategoryFilter || 'all';
    const availableExpCats = expScopeFilter === 'pessoal'
      ? HOF.EXP_CATEGORIES.pessoal
      : (expScopeFilter === 'clinica'
        ? HOF.EXP_CATEGORIES.clinica
        : [...HOF.EXP_CATEGORIES.clinica, ...HOF.EXP_CATEGORIES.pessoal]);

    const emptySessionText = scope === 'all'
      ? 'Nenhum atendimento registrado até o momento.'
      : (scope === 'year' ? `Nenhum atendimento registrado em ${year}.` : 'Nenhum atendimento registrado neste mês.');

    return `
      <div class="page-wrap">
        <div class="page-head">
          <div>
            <div class="eyebrow">Vida Financeira Centralizada</div>
            <h1 class="page-h1">Financeiro & Controle de Gastos</h1>
            <p class="page-sub">Receitas, gastos do consultório, despesas pessoais e saldo líquido em um só lugar.</p>
          </div>
          <div class="head-actions">
            <select class="form-select" id="finScopeSelect" style="width:auto;">
              <option value="month" ${scope === 'month' ? 'selected' : ''}>Mês selecionado</option>
              <option value="year" ${scope === 'year' ? 'selected' : ''}>Ano inteiro (${esc(year)})</option>
              <option value="all" ${scope === 'all' ? 'selected' : ''}>Todo o período</option>
            </select>
            ${scope === 'all' ? '' : `<input type="month" class="form-input" id="finMonthInput" value="${esc(month)}" style="width:auto;">`}
            <button type="button" class="btn-secondary" id="${tab === 'expenses' ? 'exportExpensesBtn' : 'exportFinanceBtn'}">${HOF.ICONS.download}<span>Exportar CSV</span></button>
            <button type="button" class="btn-primary" id="newExpenseBtn">${HOF.ICONS.plus}<span>Novo Gasto</span></button>
          </div>
        </div>

        <div class="subtabs">
          <button type="button" class="subtab-btn ${tab === 'overview' ? 'active' : ''}" data-fin-tab="overview">Visão Geral (Caixa Real)</button>
          <button type="button" class="subtab-btn ${tab === 'expenses' ? 'active' : ''}" data-fin-tab="expenses">Gastos · Consultório & Pessoal (${periodExpenses.length})</button>
          <button type="button" class="subtab-btn ${tab === 'revenues' ? 'active' : ''}" data-fin-tab="revenues">Receitas de Atendimentos (${sessions.length})</button>
        </div>

        ${tab === 'overview' ? `
          <div class="kpi-grid">
            <div class="kpi-card highlight">
              <div class="kpi-label">Faturamento Bruto</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(gross))}</div>
              <div class="kpi-sub">${sessions.length} atendimento(s) ${scopeText}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Gastos Consultório</div>
              <div class="kpi-val" style="color:var(--danger);">${esc(HOF.fmtMoney(clinicExpTotal))}</div>
              <div class="kpi-sub">${clinicExpList.length} despesa(s) da clínica</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Resultado Consultório</div>
              <div class="kpi-val" style="color:${clinicResult >= 0 ? 'var(--ok)' : 'var(--danger)'};">${esc(HOF.fmtMoney(clinicResult))}</div>
              <div class="kpi-sub">Faturamento &minus; gastos da clínica</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Gastos Pessoais</div>
              <div class="kpi-val" style="color:var(--warn);">${esc(HOF.fmtMoney(personalExpTotal))}</div>
              <div class="kpi-sub">${personalExpList.length} lançamento(s) pessoais</div>
            </div>
          </div>

          <div class="kpi-grid kpi-grid-3" style="margin-bottom:18px;">
            <div class="kpi-card highlight">
              <div class="kpi-label">Saldo Livre Total</div>
              <div class="kpi-val" style="color:${netFreeBalance >= 0 ? 'var(--ok)' : 'var(--danger)'};">${esc(HOF.fmtMoney(netFreeBalance))}</div>
              <div class="kpi-sub">Receitas &minus; Consultório &minus; Pessoal</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Contas a Pagar (${scopeText})</div>
              <div class="kpi-val" style="color:var(--warn);">${esc(HOF.fmtMoney(billsPendingTotal))}</div>
              <div class="kpi-sub">${periodExpenses.filter((e) => e.status === 'pendente').length} conta(s) pendente(s)</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">A Receber (Pacientes)</div>
              <div class="kpi-val" style="color:var(--info);">${esc(HOF.fmtMoney(pendingReceivables))}</div>
              <div class="kpi-sub">Em aberto ${scopeText}</div>
            </div>
          </div>

          <div class="two-col">
            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Gastos por Categoria</h2>
                <button type="button" class="btn-secondary sm" data-fin-tab="expenses">Gerenciar Gastos</button>
              </div>
              ${!catRows.length ? '<div class="empty-box">Nenhum gasto lançado neste período. Clique em <strong>+ Novo Gasto</strong> para registrar despesas da clínica ou pessoais.</div>' : catRows.map((c) => `
                <div class="bar-row">
                  <div class="bar-top">
                    <span>
                      <span class="badge ${c.scope === 'pessoal' ? 'info' : 'accent'}">${c.scope === 'pessoal' ? 'Pessoal' : 'Clínica'}</span>
                      <strong>${esc(c.label)}</strong> (${c.count}x)
                    </span>
                    <span>${esc(HOF.fmtMoney(c.val))}</span>
                  </div>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.val / maxCatVal) * 100)}%"></div></div>
                </div>
              `).join('')}
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Receitas por Forma de Pagamento</h2>
                <button type="button" class="btn-secondary sm" data-fin-tab="revenues">Ver Receitas</button>
              </div>
              ${Object.values(byMethod).filter((m) => m.count > 0).length === 0 ? '<div class="empty-box">Sem recebimentos neste período.</div>' : Object.values(byMethod).filter((m) => m.count > 0).map((m) => `
                <div class="bar-row">
                  <div class="bar-top">
                    <span><strong>${esc(m.label)}</strong> (${m.count}x)</span>
                    <span>${esc(HOF.fmtMoney(m.val))}</span>
                  </div>
                  <div class="bar-track"><div class="bar-fill" style="width:${gross > 0 ? Math.round((m.val / gross) * 100) : 0}%"></div></div>
                </div>
              `).join('')}
            </section>
          </div>
        ` : ''}

        ${tab === 'expenses' ? `
          <div class="kpi-grid">
            <div class="kpi-card highlight">
              <div class="kpi-label">Total de Gastos</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(allExpTotal))}</div>
              <div class="kpi-sub">${periodExpenses.length} lançamento(s) ${scopeText}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Consultório</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(clinicExpTotal))}</div>
              <div class="kpi-sub">${clinicExpList.length} lançamento(s)</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Pessoal</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(personalExpTotal))}</div>
              <div class="kpi-sub">${personalExpList.length} lançamento(s)</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">A Pagar (Pendentes)</div>
              <div class="kpi-val" style="color:${billsPendingTotal > 0 ? 'var(--warn)' : 'var(--ok)'};">${esc(HOF.fmtMoney(billsPendingTotal))}</div>
              <div class="kpi-sub">${periodExpenses.filter((e) => e.status === 'pendente').length} conta(s) em aberto</div>
            </div>
          </div>

          <div class="toolbar">
            <div class="search-box">
              <input class="form-input" id="expSearchInput" value="${esc(state.expenseSearch || '')}" placeholder="Buscar por descrição, fornecedor ou categoria...">
            </div>
            <select class="form-select" id="expCatFilterSelect" style="width:auto;">
              <option value="all">Todas as categorias</option>
              ${availableExpCats.map((c) => `<option value="${c.id}" ${expCatFilter === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
            </select>
            <div class="filter-pills">
              ${[
                { id: 'all', lbl: 'Todos' },
                { id: 'clinica', lbl: 'Consultório' },
                { id: 'pessoal', lbl: 'Pessoal' }
              ].map((f) => `<button type="button" class="filter-pill ${expScopeFilter === f.id ? 'active' : ''}" data-exp-scope="${f.id}">${f.lbl}</button>`).join('')}
            </div>
            <div class="filter-pills">
              ${[
                { id: 'all', lbl: 'Todos status' },
                { id: 'pago', lbl: 'Pagos' },
                { id: 'pendente', lbl: 'A Pagar' }
              ].map((f) => `<button type="button" class="filter-pill ${expStatusFilter === f.id ? 'active' : ''}" data-exp-status="${f.id}">${f.lbl}</button>`).join('')}
            </div>
          </div>

          <div class="table-panel">
            ${!filteredExpenses.length ? '<div class="empty-box">Nenhum gasto encontrado neste filtro. Clique em <strong>+ Novo Gasto</strong> para registrar.</div>' : `
              <table class="data-table responsive">
                <thead>
                  <tr>
                    <th>Vencimento</th>
                    <th>Descrição</th>
                    <th>Centro / Categoria</th>
                    <th>Pagamento</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredExpenses.map((ex) => {
                    const due = ex.dueDate || ex.date;
                    const diff = HOF.diffDaysFromToday(due);
                    const isOverdue = ex.status === 'pendente' && diff !== null && diff < 0;
                    return `
                      <tr>
                        <td data-label="Vencimento">
                          ${HOF.fmtDateBr(due)}
                          ${isOverdue ? '<div style="margin-top:2px;"><span class="badge danger">Atrasado</span></div>' : ''}
                        </td>
                        <td data-label="Descrição">
                          <strong>${esc(ex.title)}</strong>
                          <div style="font-size:0.78rem;color:var(--muted);">
                            ${ex.supplier ? esc(ex.supplier) : ''}
                            ${ex.recurring ? ' · Recorrente' : ''}
                            ${Number(ex.installmentTotal) > 1 ? ` · Parcela ${ex.installmentIndex}/${ex.installmentTotal}` : ''}
                          </div>
                        </td>
                        <td data-label="Centro / Categoria">
                          <span class="badge ${ex.scope === 'pessoal' ? 'info' : 'accent'}">${ex.scope === 'pessoal' ? 'Pessoal' : 'Consultório'}</span>
                          <div style="font-size:0.78rem;margin-top:2px;">${esc(expCatLabel(ex.scope || 'clinica', ex.category))}</div>
                        </td>
                        <td data-label="Pagamento">${esc(payLabel(ex.paymentMethod))}</td>
                        <td data-label="Valor"><strong>${esc(HOF.fmtMoney(ex.amount))}</strong></td>
                        <td data-label="Status">
                          <button type="button" class="btn-secondary sm" data-toggle-expense="${esc(ex.id)}" title="Clique para alternar Pago / A Pagar">
                            <span class="badge ${ex.status === 'pago' ? 'ok' : 'warn'}">${ex.status === 'pago' ? 'Pago' : 'A Pagar'}</span>
                          </button>
                        </td>
                        <td data-label="Ações">
                          <div class="row-actions">
                            <button type="button" class="btn-secondary sm" data-dup-expense="${esc(ex.id)}" title="Duplicar para o próximo mês">+ Próx. Mês</button>
                            <button type="button" class="btn-secondary sm" data-edit-expense="${esc(ex.id)}">Editar</button>
                            <button type="button" class="btn-danger sm" data-del-expense="${esc(ex.id)}">Excluir</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            `}
          </div>
        ` : ''}

        ${tab === 'revenues' ? `
          <div class="kpi-grid">
            <div class="kpi-card highlight">
              <div class="kpi-label">Faturamento Bruto</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(gross))}</div>
              <div class="kpi-sub">${sessions.length} atendimento(s) ${scopeText}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Custo de Insumos</div>
              <div class="kpi-val">${esc(HOF.fmtMoney(matCost))}</div>
              <div class="kpi-sub">Produtos e seringas utilizados</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Lucro Estimado (Proc.)</div>
              <div class="kpi-val" style="color:var(--ok);">${esc(HOF.fmtMoney(grossProfit))}</div>
              <div class="kpi-sub">Margem de ${margin}%</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">A Receber / Pendente</div>
              <div class="kpi-val" style="color:var(--warn);">${esc(HOF.fmtMoney(pendingReceivables))}</div>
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
                    <span>${esc(HOF.fmtMoney(pr.val))} <span style="color:var(--ok);font-size:0.78rem;">(Lucro ${esc(HOF.fmtMoney(pr.val - pr.cost))})</span></span>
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
                    <span>${esc(HOF.fmtMoney(m.val))}</span>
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
            ${!sessions.length ? `<div class="empty-box">${emptySessionText}</div>` : `
              <table class="data-table responsive">
                <thead><tr><th>Data</th><th>Paciente</th><th>Procedimentos</th><th>Pagamento</th><th>Valor</th><th>Status</th></tr></thead>
                <tbody>
                  ${sessions.map((s) => {
                    const mObj = HOF.PAY_METHODS.find((m) => m.id === s.paymentMethod) || { label: s.paymentMethod };
                    return `
                      <tr>
                        <td data-label="Data">${HOF.fmtDateBr(s.date)}</td>
                        <td data-label="Paciente"><button type="button" class="btn-secondary sm" data-edit-patient="${esc(s.patientId)}">${esc(s.patientName)}</button></td>
                        <td data-label="Procedimentos">${esc((s.items || []).map((i) => i.procedureName).join(', '))}</td>
                        <td data-label="Pagamento">${esc(mObj.label)}${Number(s.installments) > 1 ? ` (${s.installments}x)` : ''}</td>
                        <td data-label="Valor"><strong>${esc(HOF.fmtMoney(s.totalValue))}</strong></td>
                        <td data-label="Status"><span class="badge ${s.paymentStatus === 'paid' ? 'ok' : (s.paymentStatus === 'partial' ? 'warn' : 'danger')}">${s.paymentStatus === 'paid' ? 'Pago' : (s.paymentStatus === 'partial' ? 'Parcial' : 'Pendente')}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            `}
          </div>
        ` : ''}
      </div>
    `;
  };

  HOF.renderExpenseModal = function () {
    const ex = HOF.state.expenseModal;
    if (!ex) return '';
    const esc = HOF.esc;
    const isNew = !ex.id;
    const scope = ex.scope === 'pessoal' ? 'pessoal' : 'clinica';
    const cats = HOF.EXP_CATEGORIES[scope] || HOF.EXP_CATEGORIES.clinica;
    const inst = Number(ex.installments) || 1;
    const amt = Number(ex.amount) || 0;

    return `
      <div class="modal-backdrop">
        <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="Despesa">
          <div class="modal-head">
            <h2 class="modal-title">${isNew ? 'Novo Gasto / Despesa' : `Editar Gasto · ${esc(ex.title)}`}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="expense">Fechar</button>
          </div>
          <form id="expenseForm">
            <div class="form-grid-3">
              <div class="form-group">
                <label for="expScope">Centro Financeiro</label>
                <select class="form-select" id="expScope">
                  <option value="clinica" ${scope === 'clinica' ? 'selected' : ''}>Consultório</option>
                  <option value="pessoal" ${scope === 'pessoal' ? 'selected' : ''}>Pessoal</option>
                </select>
              </div>
              <div class="form-group">
                <label for="expCategory">Categoria</label>
                <select class="form-select" id="expCategory">
                  ${cats.map((c) => `<option value="${c.id}" ${ex.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="expStatus">Status</label>
                <select class="form-select" id="expStatus">
                  <option value="pago" ${(ex.status || 'pago') === 'pago' ? 'selected' : ''}>Pago</option>
                  <option value="pendente" ${ex.status === 'pendente' ? 'selected' : ''}>A Pagar</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="expTitle">Descrição do Gasto *</label>
                <input class="form-input" id="expTitle" required value="${esc(ex.title || '')}" placeholder="Ex: Aluguel consultório, Mercado, Fatura cartão">
              </div>
              <div class="form-group">
                <label for="expAmount">${isNew && inst > 1 ? 'Valor Total da Compra (R$) *' : 'Valor (R$) *'}</label>
                <input class="form-input" id="expAmount" type="number" min="0" step="0.01" required value="${esc(amt)}">
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label for="expDate">Data da Compra</label>
                <input class="form-input" id="expDate" type="date" required value="${esc(ex.date || HOF.todayIso())}">
              </div>
              <div class="form-group">
                <label for="expDueDate">Data de Vencimento</label>
                <input class="form-input" id="expDueDate" type="date" required value="${esc(ex.dueDate || ex.date || HOF.todayIso())}">
              </div>
              <div class="form-group">
                <label for="expPayMethod">Forma de Pagamento</label>
                <select class="form-select" id="expPayMethod">
                  ${HOF.PAY_METHODS.map((m) => `<option value="${m.id}" ${(ex.paymentMethod || 'pix') === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="expSupplier">Fornecedor / Estabelecimento</label>
                <input class="form-input" id="expSupplier" value="${esc(ex.supplier || '')}" placeholder="Ex: Enel, Galderma, Supermercado">
              </div>
              ${isNew ? `
                <div class="form-group">
                  <label for="expInstallments">Parcelamento (divide nos próximos meses)</label>
                  <select class="form-select" id="expInstallments">
                    ${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => `<option value="${n}" ${inst === n ? 'selected' : ''}>${n === 1 ? '1x (À vista / Único)' : `${n}x mensais`}</option>`).join('')}
                  </select>
                </div>
              ` : `
                <div class="form-group">
                  <label>Recorrência / Parcela</label>
                  <div class="code-box" style="margin-top:2px;">
                    ${Number(ex.installmentTotal) > 1 ? `Parcela ${ex.installmentIndex}/${ex.installmentTotal}` : 'Lançamento único'}
                  </div>
                </div>
              `}
            </div>

            <label class="checkbox-row" style="margin-bottom:12px;">
              <input type="checkbox" id="expRecurring" ${ex.recurring ? 'checked' : ''}>
              <span>Conta fixa mensal (facilita duplicar para o próximo mês)</span>
            </label>

            <div class="form-group">
              <label for="expNotes">Observações</label>
              <textarea class="form-textarea" id="expNotes" placeholder="Detalhes opcionais...">${esc(ex.notes || '')}</textarea>
            </div>

            <div class="modal-foot">
              <div>
                ${!isNew ? `<button type="button" class="btn-danger" id="delExpenseModalBtn">Excluir</button>` : ''}
                ${!isNew && ex.installmentGroup ? `<button type="button" class="btn-danger" id="delExpenseGroupModalBtn">Excluir Todas as Parcelas</button>` : ''}
              </div>
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="expense">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar Gasto</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.bindInventoryFinanceEvents = function () {
    const state = HOF.state;
    const api = HOF.api;
    const showToast = HOF.showToast;
    const render = HOF.render;

    const openNewInventoryModal = () => {
      state.inventoryItemModal = {
        id: '',
        name: '',
        category: 'toxina',
        brand: '',
        lot: '',
        expiryDate: '',
        unit: 'un',
        quantity: 0,
        minQty: 2,
        unitCost: 0,
        supplier: '',
        procedureId: '',
        notes: ''
      };
      render();
    };

    const openNewExpenseModal = (defaultScope = 'clinica') => {
      const sc = state.expenseScopeFilter === 'pessoal' ? 'pessoal' : defaultScope;
      state.expenseModal = {
        id: '',
        title: '',
        scope: sc,
        category: sc === 'pessoal' ? 'moradia' : 'insumos',
        amount: 0,
        date: HOF.todayIso(),
        dueDate: HOF.todayIso(),
        status: 'pago',
        paymentMethod: 'pix',
        recurring: false,
        installments: 1,
        supplier: '',
        notes: ''
      };
      render();
    };

    document.getElementById('todayGoExpensesBtn')?.addEventListener('click', () => {
      state.view = 'finance';
      state.financeTab = 'expenses';
      render();
    });

    document.getElementById('newInventoryBtn')?.addEventListener('click', openNewInventoryModal);

    document.getElementById('exportInventoryBtn')?.addEventListener('click', () => {
      const rows = [['Produto', 'Categoria', 'Marca', 'Lote', 'Validade', 'Qtd', 'Unidade', 'Mínimo', 'Custo Unit.', 'Total', 'Fornecedor']];
      (state.crm?.inventory || []).forEach((it) => {
        rows.push([
          it.name || '',
          invCatLabel(it.category),
          it.brand || '',
          it.lot || '',
          HOF.fmtDateBr(it.expiryDate),
          String(it.quantity ?? 0),
          it.unit || 'un',
          String(it.minQty ?? 0),
          String(it.unitCost ?? 0),
          String(((Number(it.quantity) || 0) * (Number(it.unitCost) || 0)).toFixed(2)),
          it.supplier || ''
        ]);
      });
      HOF.downloadCsv(`estoque-hof-${HOF.todayIso()}.csv`, rows);
    });

    document.getElementById('invSearchInput')?.addEventListener('input', (e) => {
      state.invSearch = e.target.value;
      render();
      const inp = document.getElementById('invSearchInput');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    document.getElementById('invCatFilterSelect')?.addEventListener('change', (e) => {
      state.invCatFilter = e.target.value || 'all';
      render();
    });
    document.querySelectorAll('[data-inv-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        state.invFilter = b.getAttribute('data-inv-filter');
        render();
      });
    });

    document.querySelectorAll('[data-edit-inv]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = HOF.getInventoryItem(b.getAttribute('data-edit-inv'));
        if (!it) return;
        state.inventoryItemModal = Object.assign({}, it);
        render();
      });
    });

    document.querySelectorAll('[data-open-inv-move]').forEach((b) => {
      b.addEventListener('click', () => {
        state.inventoryMoveModal = {
          id: b.getAttribute('data-open-inv-move'),
          type: b.getAttribute('data-move-type') || 'entrada',
          quantity: 1
        };
        render();
      });
    });

    document.querySelectorAll('[data-del-inv]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.getAttribute('data-del-inv');
        if (!window.confirm('Remover este produto do estoque?')) return;
        try {
          const r = await api('delete_inventory_item', { id });
          state.crm = r.crm;
          showToast('Produto removido do estoque.');
          render();
        } catch (err) { showToast(err.message); }
      });
    });

    // Inventory Item Modal
    if (state.inventoryItemModal) {
      document.getElementById('invCreateExpense')?.addEventListener('change', (e) => {
        const box = document.getElementById('invExpenseFields');
        if (box) box.style.display = e.target.checked ? 'block' : 'none';
      });

      document.getElementById('inventoryItemForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const createExpense = !!document.getElementById('invCreateExpense')?.checked;
          const r = await api('save_inventory_item', {
            id: state.inventoryItemModal.id || '',
            name: document.getElementById('invName').value.trim(),
            category: document.getElementById('invCategory').value,
            brand: document.getElementById('invBrand').value.trim(),
            unit: document.getElementById('invUnit').value,
            quantity: parseFloat(document.getElementById('invQty').value) || 0,
            minQty: parseFloat(document.getElementById('invMinQty').value) || 0,
            unitCost: parseFloat(document.getElementById('invUnitCost').value) || 0,
            lot: document.getElementById('invLot').value.trim(),
            expiryDate: document.getElementById('invExpiry').value,
            supplier: document.getElementById('invSupplier').value.trim(),
            procedureId: document.getElementById('invProcId').value,
            notes: document.getElementById('invNotes').value.trim(),
            createExpense,
            expenseDate: document.getElementById('invExpDate')?.value || HOF.todayIso(),
            expensePaymentMethod: document.getElementById('invExpMethod')?.value || 'pix',
            expenseStatus: document.getElementById('invExpStatus')?.value || 'pago'
          });
          state.crm = r.crm;
          state.inventoryItemModal = null;
          showToast(createExpense ? 'Produto salvo e gasto lançado!' : 'Produto salvo!');
          render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Inventory Move Modal
    if (state.inventoryMoveModal) {
      document.getElementById('mvType')?.addEventListener('change', (e) => {
        state.inventoryMoveModal.type = e.target.value;
        state.inventoryMoveModal.quantity = parseFloat(document.getElementById('mvQty')?.value) || 1;
        render();
      });
      document.getElementById('mvCreateExpense')?.addEventListener('change', (e) => {
        const box = document.getElementById('mvExpenseFields');
        if (box) box.style.display = e.target.checked ? 'block' : 'none';
      });
      document.getElementById('inventoryMoveForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const type = document.getElementById('mvType').value;
          const createExpense = type === 'entrada' && !!document.getElementById('mvCreateExpense')?.checked;
          const r = await api('adjust_inventory', {
            id: state.inventoryMoveModal.id,
            type,
            quantity: parseFloat(document.getElementById('mvQty').value) || 0,
            unitCost: parseFloat(document.getElementById('mvUnitCost')?.value) || 0,
            lot: document.getElementById('mvLot')?.value.trim() || '',
            expiryDate: document.getElementById('mvExpiry')?.value || '',
            note: document.getElementById('mvNote').value.trim(),
            createExpense,
            expenseDate: document.getElementById('mvExpDate')?.value || HOF.todayIso(),
            expensePaymentMethod: document.getElementById('mvExpMethod')?.value || 'pix',
            expenseStatus: document.getElementById('mvExpStatus')?.value || 'pago'
          });
          state.crm = r.crm;
          state.inventoryMoveModal = null;
          showToast(createExpense ? 'Estoque movimentado e compra lançada nos gastos!' : 'Estoque atualizado!');
          render();
        } catch (err) { showToast(err.message); }
      });
    }

    // Finance tabs & Expense controls
    document.querySelectorAll('[data-fin-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        state.financeTab = b.getAttribute('data-fin-tab');
        render();
      });
    });

    document.getElementById('newExpenseBtn')?.addEventListener('click', () => openNewExpenseModal('clinica'));

    document.getElementById('exportExpensesBtn')?.addEventListener('click', () => {
      const rows = [['Vencimento', 'Data', 'Descrição', 'Centro', 'Categoria', 'Fornecedor', 'Pagamento', 'Valor', 'Status', 'Parcela']];
      HOF.getFilteredExpenses().forEach((ex) => {
        rows.push([
          HOF.fmtDateBr(ex.dueDate || ex.date),
          HOF.fmtDateBr(ex.date),
          ex.title || '',
          ex.scope === 'pessoal' ? 'Pessoal' : 'Consultório',
          expCatLabel(ex.scope || 'clinica', ex.category),
          ex.supplier || '',
          payLabel(ex.paymentMethod),
          String(ex.amount ?? 0),
          ex.status === 'pago' ? 'Pago' : 'A Pagar',
          Number(ex.installmentTotal) > 1 ? `${ex.installmentIndex}/${ex.installmentTotal}` : '1/1'
        ]);
      });
      HOF.downloadCsv(`gastos-hof-${HOF.todayIso()}.csv`, rows);
    });

    document.getElementById('expSearchInput')?.addEventListener('input', (e) => {
      state.expenseSearch = e.target.value;
      render();
      const inp = document.getElementById('expSearchInput');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    document.getElementById('expCatFilterSelect')?.addEventListener('change', (e) => {
      state.expenseCategoryFilter = e.target.value || 'all';
      render();
    });
    document.querySelectorAll('[data-exp-scope]').forEach((b) => {
      b.addEventListener('click', () => {
        state.expenseScopeFilter = b.getAttribute('data-exp-scope');
        state.expenseCategoryFilter = 'all';
        render();
      });
    });
    document.querySelectorAll('[data-exp-status]').forEach((b) => {
      b.addEventListener('click', () => {
        state.expenseStatusFilter = b.getAttribute('data-exp-status');
        render();
      });
    });

    document.querySelectorAll('[data-toggle-expense]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          const r = await api('toggle_expense_status', { id: b.getAttribute('data-toggle-expense') });
          state.crm = r.crm;
          showToast(r.expense?.status === 'pago' ? 'Conta marcada como paga!' : 'Conta marcada como a pagar.');
          render();
        } catch (err) { showToast(err.message); }
      });
    });

    document.querySelectorAll('[data-dup-expense]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          const r = await api('duplicate_expense_next_month', { id: b.getAttribute('data-dup-expense') });
          state.crm = r.crm;
          showToast('Despesa duplicada para o próximo mês!');
          render();
        } catch (err) { showToast(err.message); }
      });
    });

    document.querySelectorAll('[data-edit-expense]').forEach((b) => {
      b.addEventListener('click', () => {
        const ex = (state.crm?.expenses || []).find((x) => x.id === b.getAttribute('data-edit-expense'));
        if (!ex) return;
        state.expenseModal = Object.assign({}, ex);
        render();
      });
    });

    document.querySelectorAll('[data-del-expense]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.getAttribute('data-del-expense');
        if (!window.confirm('Excluir este lançamento de gasto?')) return;
        try {
          const r = await api('delete_expense', { id });
          state.crm = r.crm;
          showToast('Gasto excluído.');
          render();
        } catch (err) { showToast(err.message); }
      });
    });

    // Expense Modal
    if (state.expenseModal) {
      document.getElementById('expScope')?.addEventListener('change', (e) => {
        const newScope = e.target.value === 'pessoal' ? 'pessoal' : 'clinica';
        state.expenseModal.scope = newScope;
        state.expenseModal.category = HOF.EXP_CATEGORIES[newScope][0].id;
        state.expenseModal.title = document.getElementById('expTitle')?.value || '';
        state.expenseModal.amount = parseFloat(document.getElementById('expAmount')?.value) || 0;
        state.expenseModal.date = document.getElementById('expDate')?.value || HOF.todayIso();
        state.expenseModal.dueDate = document.getElementById('expDueDate')?.value || HOF.todayIso();
        state.expenseModal.status = document.getElementById('expStatus')?.value || 'pago';
        state.expenseModal.paymentMethod = document.getElementById('expPayMethod')?.value || 'pix';
        state.expenseModal.supplier = document.getElementById('expSupplier')?.value || '';
        state.expenseModal.notes = document.getElementById('expNotes')?.value || '';
        state.expenseModal.recurring = !!document.getElementById('expRecurring')?.checked;
        render();
      });

      document.getElementById('delExpenseModalBtn')?.addEventListener('click', async () => {
        if (!window.confirm('Excluir esta despesa?')) return;
        try {
          const r = await api('delete_expense', { id: state.expenseModal.id });
          state.crm = r.crm;
          state.expenseModal = null;
          showToast('Gasto excluído.');
          render();
        } catch (err) { showToast(err.message); }
      });

      document.getElementById('delExpenseGroupModalBtn')?.addEventListener('click', async () => {
        if (!window.confirm('Excluir todas as parcelas deste grupo?')) return;
        try {
          const r = await api('delete_expense', { id: state.expenseModal.id, deleteGroup: true });
          state.crm = r.crm;
          state.expenseModal = null;
          showToast('Todas as parcelas foram excluídas.');
          render();
        } catch (err) { showToast(err.message); }
      });

      document.getElementById('expenseForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const installments = parseInt(document.getElementById('expInstallments')?.value || '1', 10) || 1;
          const r = await api('save_expense', {
            id: state.expenseModal.id || '',
            scope: document.getElementById('expScope').value,
            category: document.getElementById('expCategory').value,
            status: document.getElementById('expStatus').value,
            title: document.getElementById('expTitle').value.trim(),
            amount: parseFloat(document.getElementById('expAmount').value) || 0,
            date: document.getElementById('expDate').value,
            dueDate: document.getElementById('expDueDate').value,
            paymentMethod: document.getElementById('expPayMethod').value,
            supplier: document.getElementById('expSupplier').value.trim(),
            installments,
            recurring: !!document.getElementById('expRecurring')?.checked,
            notes: document.getElementById('expNotes').value.trim()
          });
          state.crm = r.crm;
          state.expenseModal = null;
          showToast(installments > 1 ? `Gasto parcelado em ${installments}x lançado!` : 'Gasto salvo!');
          render();
        } catch (err) { showToast(err.message); }
      });
    }
  };
})();
