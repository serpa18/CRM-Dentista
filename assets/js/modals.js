(function () {
  'use strict';

  const HOF = (window.HOF = window.HOF || {});

  HOF.renderLeadModal = function () {
    const { state, esc, formatPhone, buildWaUrl, fmtMoney, fmtDateTimeBr, getProcedures, getProcedureById, STAGES, ICONS } = HOF;
    const l = state.leadModal;
    if (!l) return '';
    const procs = getProcedures();
    const isEdit = Boolean(l.id);
    const selProc = getProcedureById(l.procedureId);

    return `
      <div class="modal-backdrop" id="leadModalBackdrop">
        <div class="modal-box" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Editar Lead' : 'Novo Lead'}">
          <div class="modal-head">
            <h2 class="modal-title">${isEdit ? esc(l.name) : 'Novo Lead'}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="lead">Fechar</button>
          </div>
          <form id="leadForm">
            <div class="form-grid-2">
              <div class="form-group">
                <label for="lName">Nome completo *</label>
                <input class="form-input" id="lName" required value="${esc(l.name || '')}" placeholder="Ex: Maria Clara Souza">
              </div>
              <div class="form-group">
                <label for="lPhone">WhatsApp (com DDD) *</label>
                <input class="form-input" id="lPhone" type="tel" required value="${esc(formatPhone(l.phone || ''))}" placeholder="(66) 99999-9999">
              </div>
              <div class="form-group">
                <label for="lSource">Origem</label>
                <select class="form-select" id="lSource">
                  ${['Instagram', 'Tráfego Pago', 'WhatsApp Direto', 'Indicação', 'Site / Bio', 'Outro'].map((src) => `
                    <option value="${esc(src)}" ${l.source === src ? 'selected' : ''}>${esc(src)}</option>
                  `).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="lStage">Etapa do Funil</label>
                <select class="form-select" id="lStage">
                  ${STAGES.map((st) => `<option value="${st.id}" ${l.stage === st.id ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="lProc">Procedimento de Interesse</label>
                <select class="form-select" id="lProc">
                  ${procs.map((p) => `<option value="${esc(p.id)}" ${(l.procedureId || selProc.id) === p.id ? 'selected' : ''}>${esc(p.name)} (${esc(fmtMoney(p.price))})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="lValue">Valor Estimado (R$)</label>
                <input class="form-input" id="lValue" type="number" min="0" step="0.01" value="${esc(l.value ?? selProc.price)}">
              </div>
              <div class="form-group">
                <label for="lFollowUp">Próximo Follow-up</label>
                <input class="form-input" id="lFollowUp" type="date" value="${esc(l.nextFollowUp || '')}">
              </div>
              <div class="form-group">
                <label for="lInsta">Instagram</label>
                <input class="form-input" id="lInsta" value="${esc(l.instagram || '')}" placeholder="@perfil">
              </div>
            </div>
            <div class="form-group">
              <label for="lNotes">Observações / Queixa Principal</label>
              <textarea class="form-textarea" id="lNotes" placeholder="O que a paciente procura, objeções, horários...">${esc(l.notes || '')}</textarea>
            </div>
            <div class="modal-foot">
              <div>${isEdit ? `<button type="button" class="btn-danger" id="deleteLeadBtn">Excluir</button>` : ''}</div>
              <div class="modal-foot-right">
                ${isEdit ? `
                  <a class="btn-whatsapp" href="${esc(buildWaUrl(l.phone, 'leadFollowup', { nome: (l.name || '').split(' ')[0], procedimento: l.procedureName || selProc.name }))}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>WhatsApp</span></a>
                  <button type="button" class="btn-secondary" id="scheduleLeadBtn">Agendar</button>
                  ${l.stage !== 'fechado' ? `<button type="button" class="btn-secondary" id="convertLeadBtn">Converter em Paciente</button>` : ''}
                ` : ''}
                <button type="submit" class="btn-primary">Salvar Lead</button>
              </div>
            </div>
          </form>
          ${isEdit ? `
            <div class="history-box">
              <h3 class="history-title">Histórico & Anotações</h3>
              <div class="history-add">
                <input class="form-input" id="newLeadNoteInput" placeholder="Registrar contato ou observação...">
                <button type="button" class="btn-secondary sm" id="addLeadNoteBtn">Registrar</button>
              </div>
              <div class="history-list">
                ${(l.history || []).slice().reverse().map((h) => `
                  <div class="history-item">
                    <div>${esc(h.text)}</div>
                    <div class="history-meta">${esc(fmtDateTimeBr(h.date))} · ${esc(h.by || 'Equipe')}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  };

  HOF.renderPatientModal = function () {
    const { state, esc, formatPhone, fmtMoney, fmtDateBr, fmtDateTimeBr, buildWaUrl, buildPublicUrl, getPatientSessions, getPatientPhotos, getPatientQuotes, PAY_METHODS, ICONS } = HOF;
    const p = state.patientModal;
    if (!p) return '';
    const isEdit = Boolean(p.id);
    const tab = state.patientTab || 'dados';
    const hasAlert = Boolean((p.specialConditions || '').trim() || (p.allergies || '').trim());
    const sessions = isEdit ? getPatientSessions(p.id) : [];
    const photos = isEdit ? getPatientPhotos(p.id) : [];
    const quotes = isEdit ? getPatientQuotes(p.id) : [];
    const totalSpent = sessions.reduce((a, s) => a + (Number(s.totalValue) || 0), 0);
    const anamnesisUrl = p.anamnesisToken ? buildPublicUrl('anamnese.html?t=' + encodeURIComponent(p.anamnesisToken)) : '';

    const consentBadge = p.imageConsent === 'autorizado'
      ? '<span class="badge ok">Imagem: Autorizada</span>'
      : (p.imageConsent === 'nao_autorizado'
        ? '<span class="badge danger">Imagem: Não Autorizada</span>'
        : '<span class="badge muted">Imagem: Pendente</span>');

    let tabBody = '';
    if (tab === 'dados' || !isEdit) {
      tabBody = `
        <form id="patientForm">
          <div class="form-grid-2">
            <div class="form-group">
              <label for="pName">Nome completo *</label>
              <input class="form-input" id="pName" required value="${esc(p.name || '')}" placeholder="Ex: Ana Paula Ferreira">
            </div>
            <div class="form-group">
              <label for="pPhone">WhatsApp (com DDD)</label>
              <input class="form-input" id="pPhone" type="tel" value="${esc(formatPhone(p.phone || ''))}" placeholder="(66) 99999-9999">
            </div>
            <div class="form-group">
              <label for="pBirth">Data de Nascimento</label>
              <input class="form-input" id="pBirth" type="date" value="${esc(p.birthDate || '')}">
            </div>
            <div class="form-group">
              <label for="pCpf">CPF</label>
              <input class="form-input" id="pCpf" value="${esc(p.cpf || '')}" placeholder="000.000.000-00">
            </div>
            <div class="form-group">
              <label for="pInsta">Instagram</label>
              <input class="form-input" id="pInsta" value="${esc(p.instagram || '')}" placeholder="@perfil">
            </div>
            <div class="form-group">
              <label for="pRef">Como conheceu / Indicação</label>
              <input class="form-input" id="pRef" value="${esc(p.referredBy || '')}" placeholder="Ex: Instagram / Indicada por...">
            </div>
          </div>

          <div class="form-group">
            <label for="pSpecial">Condição Especial (destaque clínico)</label>
            <input class="form-input" id="pSpecial" value="${esc(p.specialConditions || '')}" placeholder="Ex: Gestante, lactante, herpes labial, uso de anticoagulante, dor/sensibilidade...">
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label for="pAllergies">Alergias</label>
              <input class="form-input" id="pAllergies" value="${esc(p.allergies || '')}" placeholder="Ex: Lidocaína, dipirona, látex...">
            </div>
            <div class="form-group">
              <label for="pMeds">Medicações em uso</label>
              <input class="form-input" id="pMeds" value="${esc(p.medications || '')}" placeholder="Uso contínuo...">
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label for="pConsent">Autorização de Imagem (Antes e Depois)</label>
              <select class="form-select" id="pConsent">
                <option value="pendente" ${p.imageConsent === 'pendente' || !p.imageConsent ? 'selected' : ''}>Pendente</option>
                <option value="autorizado" ${p.imageConsent === 'autorizado' ? 'selected' : ''}>Autorizado para divulgação</option>
                <option value="nao_autorizado" ${p.imageConsent === 'nao_autorizado' ? 'selected' : ''}>Somente prontuário interno</option>
              </select>
            </div>
            <div class="form-group" style="display:flex;flex-direction:column;justify-content:flex-end;">
              ${isEdit && anamnesisUrl ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-secondary sm" id="copyAnamnesisBtn">Copiar Link Pré-Anamnese</button>
                  ${p.phone ? `<a class="btn-whatsapp sm" href="${esc(buildWaUrl(p.phone, 'anamnesisInvite', { nome: (p.name || '').split(' ')[0], link: anamnesisUrl }))}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>Enviar Anamnese</span></a>` : ''}
                </div>
              ` : '<span style="font-size:0.78rem;color:var(--muted);">O link de Pré-Anamnese é gerado ao salvar.</span>'}
            </div>
          </div>

          <div class="form-group">
            <label for="pNotes">Observações Gerais da Paciente</label>
            <textarea class="form-textarea" id="pNotes" placeholder="Preferências de anestesia, expectativas faciais, detalhes...">${esc(p.notes || '')}</textarea>
          </div>

          <div class="modal-foot">
            <div>${isEdit ? `<button type="button" class="btn-danger" id="deletePatientBtn">Excluir Ficha</button>` : ''}</div>
            <div class="modal-foot-right">
              ${isEdit ? `<button type="button" class="btn-secondary" id="schedulePatientBtn">Agendar Horário</button>` : ''}
              <button type="submit" class="btn-primary">Salvar Ficha</button>
            </div>
          </div>
        </form>
        ${isEdit ? `
          <div class="history-box">
            <h3 class="history-title">Linha do Tempo & Anotações</h3>
            <div class="history-add">
              <input class="form-input" id="newPatientNoteInput" placeholder="Registrar evolução clínica ou contato...">
              <button type="button" class="btn-secondary sm" id="addPatientNoteBtn">Registrar</button>
            </div>
            <div class="history-list">
              ${(p.history || []).slice().reverse().map((h) => `
                <div class="history-item">
                  <div>${esc(h.text)}</div>
                  <div class="history-meta">${esc(fmtDateTimeBr(h.date))} · ${esc(h.by || 'Equipe')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
    } else if (tab === 'atendimentos') {
      tabBody = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <div style="font-size:0.86rem;color:var(--muted);">
            Total investido na clínica: <strong style="color:var(--ink);">${esc(fmtMoney(totalSpent))}</strong> (${sessions.length} atendimento${sessions.length === 1 ? '' : 's'})
          </div>
          <button type="button" class="btn-primary sm" id="newSessionFromPatientBtn">${ICONS.plus}<span>Registrar Atendimento</span></button>
        </div>
        ${!sessions.length ? `
          <div class="empty-box">Nenhum procedimento registrado nesta ficha ainda. Clique em "Registrar Atendimento" acima.</div>
        ` : sessions.map((s) => {
          const payObj = PAY_METHODS.find((m) => m.id === s.paymentMethod) || { label: s.paymentMethod || 'Pix' };
          const statusCls = s.paymentStatus === 'paid' ? 'ok' : (s.paymentStatus === 'partial' ? 'warn' : 'danger');
          const statusTxt = s.paymentStatus === 'paid' ? 'Pago' : (s.paymentStatus === 'partial' ? 'Parcial' : 'Pendente');
          const mainProc = (s.items || []).map((i) => i.procedureName).join(', ');
          return `
            <div class="session-card">
              <div class="session-head">
                <div>
                  <strong>${esc(fmtDateBr(s.date))}</strong> · <span style="font-weight:700;color:var(--accent-dark);">${esc(fmtMoney(s.totalValue))}</span>
                  <span class="badge ${statusCls}" style="margin-left:6px;">${statusTxt}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-secondary sm" data-edit-session="${esc(s.id)}">Editar</button>
                  <button type="button" class="btn-danger sm" data-del-session="${esc(s.id)}">Excluir</button>
                </div>
              </div>
              <div style="font-size:0.84rem;margin-bottom:6px;">
                ${(s.items || []).map((it) => `
                  <div style="padding:3px 0;border-bottom:1px dashed var(--line);">
                    <strong>${esc(it.procedureName)}</strong>
                    ${it.region ? ` · Região: ${esc(it.region)}` : ''}
                    ${it.quantity ? ` · Qtd: ${esc(it.quantity)}` : ''}
                    ${it.brand ? ` · Marca: ${esc(it.brand)}` : ''}
                    ${it.lot ? ` · Lote: ${esc(it.lot)}` : ''}
                    ${it.inventoryName && Number(it.inventoryQty) > 0 ? `<span class="badge muted" style="margin-left:6px;">Estoque: -${esc(it.inventoryQty)} ${esc(it.inventoryUnit || 'un')} (${esc(it.inventoryName)})</span>` : ''}
                    <span style="float:right;font-weight:600;">${esc(fmtMoney(it.price))}</span>
                  </div>
                `).join('')}
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:var(--muted);margin-bottom:8px;">
                <span>Pagamento: <strong>${esc(payObj.label)}</strong>${Number(s.installments) > 1 ? ` (${s.installments}x)` : ''}${s.paymentDetails ? ' · ' + esc(s.paymentDetails) : ''}</span>
                ${Number(s.discount) > 0 ? `<span>Desconto: ${esc(fmtMoney(s.discount))}</span>` : ''}
                ${s.specialConditionSnapshot ? `<span style="color:var(--danger);">Condição: ${esc(s.specialConditionSnapshot)}</span>` : ''}
              </div>
              ${s.notes ? `<div style="font-size:0.8rem;color:var(--ink-2);margin-bottom:8px;">Obs: ${esc(s.notes)}</div>` : ''}
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                ${s.postOpDate && p.phone ? `
                  <a class="btn-whatsapp sm" data-wa-mark="postOp" data-wa-id="${esc(s.id)}" href="${esc(buildWaUrl(p.phone, 'postOpCheck', { nome: p.name.split(' ')[0], procedimento: mainProc, data: fmtDateBr(s.date) }))}" target="_blank" rel="noopener">
                    ${ICONS.whatsapp}<span>Pós-Op (${fmtDateBr(s.postOpDate)})${s.postOpSentAt ? ' ✓' : ''}</span>
                  </a>
                ` : ''}
                ${s.reviewDate && p.phone ? `
                  <a class="btn-whatsapp sm" data-wa-mark="review" data-wa-id="${esc(s.id)}" href="${esc(buildWaUrl(p.phone, 'reviewReminder', { nome: p.name.split(' ')[0], procedimento: mainProc, retorno: fmtDateBr(s.reviewDate) }))}" target="_blank" rel="noopener">
                    ${ICONS.whatsapp}<span>Revisão (${fmtDateBr(s.reviewDate)})${s.reviewSentAt ? ' ✓' : ''}</span>
                  </a>
                ` : ''}
                ${s.maintenanceDate && p.phone ? `
                  <a class="btn-whatsapp sm" data-wa-mark="maintenance" data-wa-id="${esc(s.id)}" href="${esc(buildWaUrl(p.phone, 'reactivationReminder', { nome: p.name.split(' ')[0], procedimento: mainProc, retorno: fmtDateBr(s.maintenanceDate) }))}" target="_blank" rel="noopener">
                    ${ICONS.whatsapp}<span>Manutenção (${fmtDateBr(s.maintenanceDate)})${s.maintenanceSentAt ? ' ✓' : ''}</span>
                  </a>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      `;
    } else if (tab === 'fotos') {
      const cmpA = photos.find((x) => x.id === state.comparePhotoA) || photos[0];
      const cmpB = photos.find((x) => x.id === state.comparePhotoB) || photos[1];
      tabBody = `
        <form id="photoUploadForm" class="session-card" style="margin-bottom:14px;">
          <div style="font-weight:700;font-size:0.88rem;margin-bottom:8px;">Adicionar Foto Clínica (Antes / Depois)</div>
          <div class="form-grid-3">
            <div class="form-group" style="margin-bottom:0;">
              <label for="phPhase">Fase</label>
              <select class="form-select" id="phPhase">
                <option value="antes">Antes</option>
                <option value="imediato">Imediato</option>
                <option value="retorno">Retorno (15d)</option>
                <option value="depois">Depois</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="phDate">Data</label>
              <input class="form-input" id="phDate" type="date" value="${esc(HOF.todayIso())}">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="phLabel">Ângulo / Área</label>
              <input class="form-input" id="phLabel" placeholder="Ex: Lábios frontal">
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;">
            <input type="file" id="phFile" accept="image/*" class="form-input" style="flex:1;min-width:200px;" required>
            <button type="submit" class="btn-primary sm" id="phSubmitBtn">Enviar Foto</button>
          </div>
        </form>

        ${photos.length >= 2 ? `
          <div class="session-card" style="margin-bottom:14px;">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:8px;">Comparador Lado a Lado</div>
            <div class="form-grid-2">
              <select class="form-select" id="cmpSelectA">
                ${photos.map((ph) => `<option value="${esc(ph.id)}" ${cmpA && cmpA.id === ph.id ? 'selected' : ''}>${esc(ph.phase.toUpperCase())} · ${esc(fmtDateBr(ph.date))} ${ph.label ? '(' + esc(ph.label) + ')' : ''}</option>`).join('')}
              </select>
              <select class="form-select" id="cmpSelectB">
                ${photos.map((ph) => `<option value="${esc(ph.id)}" ${cmpB && cmpB.id === ph.id ? 'selected' : ''}>${esc(ph.phase.toUpperCase())} · ${esc(fmtDateBr(ph.date))} ${ph.label ? '(' + esc(ph.label) + ')' : ''}</option>`).join('')}
              </select>
            </div>
            ${cmpA && cmpB ? `
              <div class="compare-grid">
                <div class="compare-box">
                  <img src="api.php?action=photo&id=${encodeURIComponent(cmpA.id)}" alt="Foto A">
                  <div class="compare-cap">${esc(cmpA.phase.toUpperCase())} · ${esc(fmtDateBr(cmpA.date))}</div>
                </div>
                <div class="compare-box">
                  <img src="api.php?action=photo&id=${encodeURIComponent(cmpB.id)}" alt="Foto B">
                  <div class="compare-cap">${esc(cmpB.phase.toUpperCase())} · ${esc(fmtDateBr(cmpB.date))}</div>
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${!photos.length ? '<div class="empty-box">Nenhuma foto registrada ainda.</div>' : `
          <div class="photo-grid">
            ${photos.map((ph) => `
              <div class="photo-card">
                <a href="api.php?action=photo&id=${encodeURIComponent(ph.id)}" target="_blank" rel="noopener">
                  <img src="api.php?action=photo&id=${encodeURIComponent(ph.id)}" alt="${esc(ph.phase)}">
                </a>
                <div class="photo-card-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                    <span class="badge accent">${esc(ph.phase.toUpperCase())}</span>
                    <button type="button" class="btn-danger sm" data-del-photo="${esc(ph.id)}" style="padding:2px 6px;">✕</button>
                  </div>
                  <div style="margin-top:4px;font-weight:600;">${esc(ph.label || 'Registro clínico')}</div>
                  <div style="color:var(--muted);">${esc(fmtDateBr(ph.date))}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;
    } else if (tab === 'orcamentos') {
      tabBody = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <span style="font-size:0.86rem;color:var(--muted);">Planos Full Face e Orçamentos Personalizados</span>
          <button type="button" class="btn-primary sm" id="newQuoteFromPatientBtn">${ICONS.plus}<span>Novo Orçamento</span></button>
        </div>
        ${!quotes.length ? '<div class="empty-box">Nenhum orçamento criado para esta paciente.</div>' : quotes.map((q) => {
          const qUrl = buildPublicUrl('orcamento.html?id=' + encodeURIComponent(q.id) + '&t=' + encodeURIComponent(q.token || ''));
          const qBadge = q.status === 'aprovado' ? 'ok' : (q.status === 'recusado' ? 'danger' : 'accent');
          return `
            <div class="session-card">
              <div class="session-head">
                <div>
                  <strong>${esc(q.title)}</strong>
                  <span class="badge ${qBadge}" style="margin-left:6px;">${esc((q.status || 'enviado').toUpperCase())}</span>
                </div>
                <strong style="color:var(--accent-dark);">${esc(fmtMoney(q.totalValue))}</strong>
              </div>
              <div style="font-size:0.8rem;color:var(--muted);margin-bottom:8px;">
                ${(q.items || []).map((i) => esc(i.procedureName)).join(' + ')} · Válido até ${esc(fmtDateBr(q.validUntil))}
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <a class="btn-secondary sm" href="${esc(qUrl)}" target="_blank" rel="noopener">Abrir Link/PDF</a>
                <button type="button" class="btn-secondary sm" data-copy-text="${esc(qUrl)}">Copiar Link</button>
                ${p.phone ? `<a class="btn-whatsapp sm" href="${esc(buildWaUrl(p.phone, 'quoteSend', { nome: p.name.split(' ')[0], link: qUrl }))}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>Enviar WhatsApp</span></a>` : ''}
                ${q.status !== 'aprovado' ? `<button type="button" class="btn-primary sm" data-approve-quote="${esc(q.id)}">Aprovar & Virar Atendimento</button>` : ''}
                <button type="button" class="btn-secondary sm" data-edit-quote="${esc(q.id)}">Editar</button>
                <button type="button" class="btn-danger sm" data-del-quote="${esc(q.id)}">Excluir</button>
              </div>
            </div>
          `;
        }).join('')}
      `;
    }

    return `
      <div class="modal-backdrop" id="patientModalBackdrop">
        <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="${isEdit ? esc(p.name) : 'Nova Paciente'}">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">${isEdit ? esc(p.name) : 'Nova Paciente'}</h2>
              ${isEdit ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">${consentBadge}${p.anamnesisCompletedAt ? '<span class="badge info">Pré-Anamnese OK</span>' : ''}</div>` : ''}
            </div>
            <button type="button" class="btn-secondary sm" data-close-modal="patient">Fechar</button>
          </div>

          ${hasAlert ? `
            <div class="clinical-alert">
              <div>
                <strong>Atenção Clínica / Condição Especial</strong>
                <div>${[p.specialConditions, p.allergies ? ('Alergias: ' + p.allergies) : ''].filter(Boolean).map(esc).join(' · ')}</div>
              </div>
            </div>
          ` : ''}

          ${isEdit ? `
            <div class="modal-tabs" role="tablist">
              <button type="button" class="modal-tab ${tab === 'dados' ? 'active' : ''}" data-ptab="dados">Dados & Condições</button>
              <button type="button" class="modal-tab ${tab === 'atendimentos' ? 'active' : ''}" data-ptab="atendimentos">Atendimentos (${sessions.length})</button>
              <button type="button" class="modal-tab ${tab === 'fotos' ? 'active' : ''}" data-ptab="fotos">Antes & Depois (${photos.length})</button>
              <button type="button" class="modal-tab ${tab === 'orcamentos' ? 'active' : ''}" data-ptab="orcamentos">Orçamentos (${quotes.length})</button>
            </div>
          ` : ''}

          ${tabBody}
        </div>
      </div>
    `;
  };

  HOF.renderSessionModal = function () {
    const { state, esc, fmtMoney, getProcedures, PAY_METHODS, ICONS } = HOF;
    const s = state.sessionModal;
    if (!s) return '';
    const procs = getProcedures();
    const invItems = state.crm?.inventory || [];
    const isEdit = Boolean(s.id);
    const subtotal = (s.items || []).reduce((a, it) => a + (Number(it.price) || 0), 0);
    const totalCost = (s.items || []).reduce((a, it) => a + (Number(it.materialCost) || 0), 0);
    const discount = Number(s.discount) || 0;
    const finalTotal = Math.max(0, subtotal - discount);
    const profit = finalTotal - totalCost;

    return `
      <div class="modal-backdrop" id="sessionModalBackdrop">
        <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="Atendimento">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">${isEdit ? 'Editar Atendimento' : 'Registrar Atendimento'}</h2>
              <div style="font-size:0.84rem;color:var(--muted);">Paciente: <strong>${esc(s.patientName)}</strong></div>
            </div>
            <button type="button" class="btn-secondary sm" data-close-modal="session">Fechar</button>
          </div>

          <form id="sessionForm">
            <div class="form-grid-2">
              <div class="form-group">
                <label for="sesDate">Data do Atendimento *</label>
                <input class="form-input" id="sesDate" type="date" value="${esc(s.date)}" required>
              </div>
              <div class="form-group">
                <label for="sesSpec">Condição Especial registrada nesta sessão</label>
                <input class="form-input" id="sesSpec" value="${esc(s.specialConditionSnapshot || '')}" placeholder="Ex: Anestésico tópico 30min, alergia...">
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 8px;">
              <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent-dark);">Procedimentos Realizados</strong>
              <button type="button" class="btn-secondary sm" id="addSesItemBtn">${ICONS.plus}<span>Adicionar Procedimento</span></button>
            </div>

            ${(s.items || []).map((it, idx) => `
              <div class="item-builder-row">
                <div class="form-grid-3">
                  <div class="form-group" style="margin-bottom:6px;">
                    <label>Procedimento</label>
                    <select class="form-select" data-sitem-idx="${idx}" data-sitem-field="procedureId">
                      ${procs.map((pr) => `<option value="${esc(pr.id)}" ${it.procedureId === pr.id ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group" style="margin-bottom:6px;">
                    <label>Valor (R$)</label>
                    <input class="form-input" type="number" min="0" step="0.01" data-sitem-idx="${idx}" data-sitem-field="price" value="${esc(it.price)}">
                  </div>
                  <div class="form-group" style="margin-bottom:6px;">
                    <label>Custo Insumo (R$)</label>
                    <input class="form-input" type="number" min="0" step="0.01" data-sitem-idx="${idx}" data-sitem-field="materialCost" value="${esc(it.materialCost)}">
                  </div>
                </div>
                <div class="form-grid-3">
                  <input class="form-input" data-sitem-idx="${idx}" data-sitem-field="region" value="${esc(it.region || '')}" placeholder="Região (ex: Terço sup.)">
                  <input class="form-input" data-sitem-idx="${idx}" data-sitem-field="brand" value="${esc(it.brand || '')}" placeholder="Marca (ex: Dysport, Restylane)">
                  <div style="display:flex;gap:6px;">
                    <input class="form-input" data-sitem-idx="${idx}" data-sitem-field="quantity" value="${esc(it.quantity || '')}" placeholder="Qtd (ex: 50U / 1ml)">
                    <input class="form-input" data-sitem-idx="${idx}" data-sitem-field="lot" value="${esc(it.lot || '')}" placeholder="Lote">
                    ${s.items.length > 1 ? `<button type="button" class="btn-danger sm" data-del-sitem="${idx}">✕</button>` : ''}
                  </div>
                </div>
                <div class="stock-link-row">
                  <div class="form-group" style="margin-bottom:0;">
                    <label>Baixa Automática de Estoque</label>
                    <select class="form-select" data-sitem-idx="${idx}" data-sitem-field="inventoryId">
                      <option value="">Sem baixa no estoque</option>
                      ${invItems.map((inv) => {
                        const qtyStr = Number.isInteger(Number(inv.quantity) || 0) ? String(Number(inv.quantity) || 0) : String(inv.quantity);
                        return `<option value="${esc(inv.id)}" ${it.inventoryId === inv.id ? 'selected' : ''}>${esc(inv.name)} (${esc(qtyStr)} ${esc(inv.unit || 'un')})</option>`;
                      }).join('')}
                    </select>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label>Qtd a baixar${it.inventoryUnit ? ` (${esc(it.inventoryUnit)})` : ''}</label>
                    <input class="form-input" type="number" min="0" step="0.01" data-sitem-idx="${idx}" data-sitem-field="inventoryQty" value="${esc(it.inventoryQty || '')}" placeholder="0" ${it.inventoryId ? '' : 'disabled'}>
                  </div>
                </div>
              </div>
            `).join('')}

            <div class="form-grid-3" style="margin-top:10px;">
              <div class="form-group">
                <label for="sesDiscount">Desconto / Cond. Especial (R$)</label>
                <input class="form-input" id="sesDiscount" type="number" min="0" step="0.01" value="${esc(discount)}">
              </div>
              <div class="form-group">
                <label for="sesPayMethod">Forma de Pagamento</label>
                <select class="form-select" id="sesPayMethod">
                  ${PAY_METHODS.map((m) => `<option value="${esc(m.id)}" ${s.paymentMethod === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="sesInstallments">Parcelas</label>
                <input class="form-input" id="sesInstallments" type="number" min="1" max="24" value="${esc(s.installments || 1)}">
              </div>
              <div class="form-group">
                <label for="sesPayStatus">Status Pagamento</label>
                <select class="form-select" id="sesPayStatus">
                  <option value="paid" ${s.paymentStatus === 'paid' ? 'selected' : ''}>Pago Integral</option>
                  <option value="partial" ${s.paymentStatus === 'partial' ? 'selected' : ''}>Parcial / Sinal</option>
                  <option value="pending" ${s.paymentStatus === 'pending' ? 'selected' : ''}>Pendente</option>
                </select>
              </div>
              <div class="form-group">
                <label for="sesPaidAmt">Valor já pago (R$)</label>
                <input class="form-input" id="sesPaidAmt" type="number" min="0" step="0.01" value="${esc(s.paidAmount ?? finalTotal)}">
              </div>
              <div class="form-group">
                <label for="sesPayDetails">Detalhes do pagamento</label>
                <input class="form-input" id="sesPayDetails" value="${esc(s.paymentDetails || '')}" placeholder="Ex: Entrada Pix + 4x crédito">
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label for="sesPostOp">Lembrete Pós-Op</label>
                <input class="form-input" id="sesPostOp" type="date" value="${esc(s.postOpDate || '')}">
              </div>
              <div class="form-group">
                <label for="sesReview">Retorno / Revisão (ex: 15d)</label>
                <input class="form-input" id="sesReview" type="date" value="${esc(s.reviewDate || '')}">
              </div>
              <div class="form-group">
                <label for="sesMaint">Reaplicação / Manutenção</label>
                <input class="form-input" id="sesMaint" type="date" value="${esc(s.maintenanceDate || '')}">
              </div>
            </div>

            <div class="form-group">
              <label for="sesNotes">Evolução / Observações Clínicas</label>
              <textarea class="form-textarea" id="sesNotes" placeholder="Pontos aplicados, intercorrências, orientações passadas...">${esc(s.notes || '')}</textarea>
            </div>

            <div style="background:var(--surface-2);border-radius:10px;padding:12px 14px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:0.88rem;">
              <span>Total: <strong id="sesTotalPreview" style="color:var(--accent-dark);font-size:1.05rem;">${esc(fmtMoney(finalTotal))}</strong></span>
              <span>Insumos: <strong id="sesCostPreview">${esc(fmtMoney(totalCost))}</strong></span>
              <span>Lucro Líquido Est.: <strong id="sesProfitPreview" style="color:var(--ok);">${esc(fmtMoney(profit))}</strong></span>
            </div>

            <div class="modal-foot">
              <div></div>
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="session">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar Atendimento</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.renderQuoteModal = function () {
    const { state, esc, fmtMoney, getProcedures, ICONS } = HOF;
    const q = state.quoteModal;
    if (!q) return '';
    const procs = getProcedures();
    const subtotal = (q.items || []).reduce((a, it) => a + (Number(it.price) || 0), 0);
    const total = Math.max(0, subtotal - (Number(q.discount) || 0));

    return `
      <div class="modal-backdrop" id="quoteModalBackdrop">
        <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="Orçamento Personalizado">
          <div class="modal-head">
            <h2 class="modal-title">${q.id ? 'Editar Orçamento' : 'Novo Plano / Orçamento'}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="quote">Fechar</button>
          </div>
          <form id="quoteForm">
            <div class="form-grid-2">
              <div class="form-group">
                <label for="qTitle">Título do Plano</label>
                <input class="form-input" id="qTitle" required value="${esc(q.title || 'Plano Full Face Personalizado')}">
              </div>
              <div class="form-group">
                <label for="qValid">Válido até</label>
                <input class="form-input" id="qValid" type="date" value="${esc(q.validUntil)}" required>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 8px;">
              <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent-dark);">Itens do Orçamento</strong>
              <button type="button" class="btn-secondary sm" id="addQItemBtn">${ICONS.plus}<span>Adicionar Item</span></button>
            </div>
            ${(q.items || []).map((it, idx) => `
              <div class="item-builder-row">
                <div class="form-grid-3">
                  <select class="form-select" data-qitem-idx="${idx}" data-qitem-field="procedureId">
                    ${procs.map((pr) => `<option value="${esc(pr.id)}" ${it.procedureId === pr.id ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}
                  </select>
                  <input class="form-input" data-qitem-idx="${idx}" data-qitem-field="region" value="${esc(it.region || '')}" placeholder="Região / Qtd (ex: 1ml lábios)">
                  <div style="display:flex;gap:6px;">
                    <input class="form-input" type="number" min="0" step="0.01" data-qitem-idx="${idx}" data-qitem-field="price" value="${esc(it.price)}">
                    ${q.items.length > 1 ? `<button type="button" class="btn-danger sm" data-del-qitem="${idx}">✕</button>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}

            <div class="form-grid-3" style="margin-top:10px;">
              <div class="form-group">
                <label for="qDiscount">Desconto (R$)</label>
                <input class="form-input" id="qDiscount" type="number" min="0" step="0.01" value="${esc(q.discount || 0)}">
              </div>
              <div class="form-group">
                <label for="qCash">Valor à vista / Pix (R$)</label>
                <input class="form-input" id="qCash" type="number" min="0" step="0.01" value="${esc(q.cashPrice ?? total)}">
              </div>
              <div class="form-group">
                <label for="qInst">Condição Parcelamento</label>
                <input class="form-input" id="qInst" value="${esc(q.installmentPlan || 'Até 10x sem juros no cartão')}">
              </div>
            </div>
            <div class="form-group">
              <label for="qNotes">Observações</label>
              <textarea class="form-textarea" id="qNotes">${esc(q.notes || '')}</textarea>
            </div>
            <div style="background:var(--surface-2);border-radius:10px;padding:10px 14px;font-size:0.9rem;">
              Total do Orçamento: <strong id="qTotalPreview" style="color:var(--accent-dark);">${esc(fmtMoney(total))}</strong>
            </div>

            <div class="modal-foot">
              <div></div>
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="quote">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar Orçamento</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.renderAppointmentModal = function () {
    const { state, esc, formatPhone, getProcedures, buildWaUrl, buildGcalWebLink, ICONS } = HOF;
    const a = state.appointmentModal;
    if (!a) return '';
    const patients = state.crm?.patients || [];
    const procs = getProcedures();
    const isEdit = Boolean(a.id);
    const gcalConnected = Boolean(state.crm?.settings?.googleCalendar?.connected);

    return `
      <div class="modal-backdrop" id="apptModalBackdrop">
        <div class="modal-box" role="dialog" aria-modal="true" aria-label="Agendamento">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">${isEdit ? 'Editar Agendamento' : 'Novo Agendamento'}</h2>
              <div style="font-size:0.78rem;color:var(--muted);">
                ${gcalConnected ? '<span class="badge ok">Sincroniza automático com Google Agenda</span>' : '<span class="badge muted">Google Agenda não conectado (link manual disponível)</span>'}
              </div>
            </div>
            <button type="button" class="btn-secondary sm" data-close-modal="appt">Fechar</button>
          </div>
          <form id="apptForm">
            <div class="form-grid-2">
              <div class="form-group">
                <label for="apPatientSel">Paciente cadastrada (opcional)</label>
                <select class="form-select" id="apPatientSel">
                  <option value="">— Digitar manualmente / Lead —</option>
                  ${patients.map((pt) => `<option value="${esc(pt.id)}" ${a.patientId === pt.id ? 'selected' : ''}>${esc(pt.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="apType">Tipo</label>
                <select class="form-select" id="apType">
                  <option value="avaliacao" ${a.type === 'avaliacao' ? 'selected' : ''}>Avaliação</option>
                  <option value="procedimento" ${a.type === 'procedimento' ? 'selected' : ''}>Procedimento</option>
                  <option value="retorno" ${a.type === 'retorno' ? 'selected' : ''}>Retorno / Revisão</option>
                  <option value="bloqueio" ${a.type === 'bloqueio' ? 'selected' : ''}>Bloqueio de Horário</option>
                </select>
              </div>
              <div class="form-group">
                <label for="apName">Nome da Paciente / Título *</label>
                <input class="form-input" id="apName" required value="${esc(a.patientName || '')}" placeholder="Ex: Camila Mendes">
              </div>
              <div class="form-group">
                <label for="apPhone">WhatsApp</label>
                <input class="form-input" id="apPhone" type="tel" value="${esc(formatPhone(a.phone || ''))}" placeholder="(66) 99999-9999">
              </div>
              <div class="form-group">
                <label for="apProc">Procedimento</label>
                <select class="form-select" id="apProc">
                  <option value="">— Outro / Geral —</option>
                  ${procs.map((pr) => `<option value="${esc(pr.id)}" ${a.procedureId === pr.id ? 'selected' : ''}>${esc(pr.name)} (${pr.durationMin || 60}min)</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="apStatus">Status</label>
                <select class="form-select" id="apStatus">
                  <option value="agendado" ${a.status === 'agendado' ? 'selected' : ''}>Agendado</option>
                  <option value="confirmado" ${a.status === 'confirmado' ? 'selected' : ''}>Confirmado</option>
                  <option value="concluido" ${a.status === 'concluido' ? 'selected' : ''}>Concluído</option>
                  <option value="cancelado" ${a.status === 'cancelado' ? 'selected' : ''}>Cancelado</option>
                </select>
              </div>
            </div>
            <div class="form-grid-3">
              <div class="form-group">
                <label for="apDate">Data *</label>
                <input class="form-input" id="apDate" type="date" value="${esc(a.date)}" required>
              </div>
              <div class="form-group">
                <label for="apTime">Horário *</label>
                <input class="form-input" id="apTime" type="time" value="${esc(a.startTime || '09:00')}" required>
              </div>
              <div class="form-group">
                <label for="apDur">Duração (min)</label>
                <input class="form-input" id="apDur" type="number" min="15" max="480" step="5" value="${esc(a.durationMin || 60)}" required>
              </div>
            </div>
            <div class="form-group">
              <label for="apNotes">Observações</label>
              <textarea class="form-textarea" id="apNotes" placeholder="Detalhes do atendimento...">${esc(a.notes || '')}</textarea>
            </div>
            <div class="modal-foot">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${isEdit ? `<button type="button" class="btn-danger sm" id="deleteApptBtn">Excluir</button>` : ''}
                ${isEdit ? `<a class="btn-secondary sm" href="api.php?action=appointment_ics&id=${encodeURIComponent(a.id)}">.ics</a>` : ''}
                ${isEdit ? (a.googleHtmlLink
                  ? `<a class="btn-secondary sm" href="${esc(a.googleHtmlLink)}" target="_blank" rel="noopener">Ver no Google</a>`
                  : `<a class="btn-secondary sm" href="${esc(buildGcalWebLink(a))}" target="_blank" rel="noopener">Google Web</a>`) : ''}
              </div>
              <div class="modal-foot-right">
                ${isEdit && a.phone ? `<a class="btn-whatsapp sm" href="${esc(buildWaUrl(a.phone, 'appointmentConfirm', { nome: (a.patientName || '').split(' ')[0], data: HOF.fmtDateBr(a.date), hora: a.startTime, procedimento: a.procedureName || a.type }))}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>Confirmar</span></a>` : ''}
                <button type="submit" class="btn-primary">Salvar na Agenda</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  HOF.renderAdminModal = function () {
    const { state, esc, formatPhone } = HOF;
    const a = state.adminModal;
    if (!a) return '';
    const isEdit = Boolean(a.id);
    return `
      <div class="modal-backdrop" id="adminModalBackdrop">
        <div class="modal-box" role="dialog" aria-modal="true" style="max-width:440px;">
          <div class="modal-head">
            <h2 class="modal-title">${isEdit ? 'Editar Acesso' : 'Novo Acesso ao CRM'}</h2>
            <button type="button" class="btn-secondary sm" data-close-modal="admin">Fechar</button>
          </div>
          <form id="adminForm">
            <div class="form-group">
              <label for="aName">Nome *</label>
              <input class="form-input" id="aName" required value="${esc(a.name || '')}">
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label for="aUser">Usuário (login)</label>
                <input class="form-input" id="aUser" value="${esc(a.username || '')}" placeholder="Ex: secretaria">
              </div>
              <div class="form-group">
                <label for="aPhone">WhatsApp (com DDD)</label>
                <input class="form-input" id="aPhone" type="tel" value="${esc(formatPhone(a.phone || ''))}" placeholder="(66) 99999-9999">
              </div>
            </div>
            <div class="form-group">
              <label for="aPass">${isEdit ? 'Nova senha (em branco para manter)' : 'Senha inicial (mín. 4 caracteres) *'}</label>
              <input class="form-input" id="aPass" type="password" ${isEdit ? '' : 'required minlength="4"'}>
            </div>
            <div class="form-group">
              <label for="aActive">Status</label>
              <select class="form-select" id="aActive">
                <option value="1" ${a.active !== false ? 'selected' : ''}>Ativo</option>
                <option value="0" ${a.active === false ? 'selected' : ''}>Desativado</option>
              </select>
            </div>
            <div class="modal-foot">
              <div></div>
              <div class="modal-foot-right">
                <button type="button" class="btn-secondary" data-close-modal="admin">Cancelar</button>
                <button type="submit" class="btn-primary">Salvar Acesso</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  };
})();
