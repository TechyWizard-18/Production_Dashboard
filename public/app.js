/**
 * ============================================================
 * SAP B1 Production Orders Dashboard - Application Logic
 * ============================================================
 * Fetches real data from SAP B1 SQL Server via backend API.
 * Handles: filtering, sorting, pagination, KPI calculations,
 * row rendering, urgency detection, modal details, CSV export.
 * ============================================================
 */

(function () {
    'use strict';

    // ===== Constants =====
    const ROWS_PER_PAGE = 15;
    const DUE_SOON_DAYS = 3;

    // ===== State =====
    let state = {
        data: [],
        filteredData: [],
        currentPage: 1,
        sort: { key: 'DueDate', direction: 'desc' },
        filters: {
            status: 'all',
            itemCode: '',
            dateFrom: '',
            dateTo: '',
            dateType: 'DueDate',
            urgency: 'all'
        },
        loading: false
    };

    // ===== Service Dashboard State =====
    let serviceState = {
        data: [],
        filteredData: [],
        currentPage: 1,
        sort: { key: 'callID', direction: 'desc' },
        filters: {
            status: 'all',
            priority: 'all',
            warranty: 'all',
            customer: '',
            subject: '',
            technician: '',
            machine: '',
            dateFrom: '',
            dateTo: ''
        },
        loading: false,
        currentView: 'production'  // 'production' or 'service'
    };

    // ===== DOM Cache =====
    const dom = {
        tableBody: document.getElementById('tableBody'),
        kpiTotalValue: document.getElementById('kpiTotalValue'),
        kpiReleasedValue: document.getElementById('kpiReleasedValue'),
        kpiClosedValue: document.getElementById('kpiClosedValue'),
        kpiOverdueValue: document.getElementById('kpiOverdueValue'),
        overallProgressValue: document.getElementById('overallProgressValue'),
        overallProgressFill: document.getElementById('overallProgressFill'),
        progressPlanned: document.getElementById('progressPlanned'),
        progressCompleted: document.getElementById('progressCompleted'),
        recordCount: document.getElementById('recordCount'),
        pageNumbers: document.getElementById('pageNumbers'),
        btnPrevPage: document.getElementById('btnPrevPage'),
        btnNextPage: document.getElementById('btnNextPage'),
        filterStatus: document.getElementById('filterStatus'),
        filterItemCode: document.getElementById('filterItemCode'),
        filterDateFrom: document.getElementById('filterDateFrom'),
        filterDateTo: document.getElementById('filterDateTo'),
        filterDateType: document.getElementById('filterDateType'),
        filterUrgency: document.getElementById('filterUrgency'),
        btnClearFilters: document.getElementById('btnClearFilters'),
        btnRefresh: document.getElementById('btnRefresh'),
        btnExport: document.getElementById('btnExport'),
        lastUpdated: document.getElementById('lastUpdated'),
        detailModal: document.getElementById('detailModal'),
        modalTitle: document.getElementById('modalTitle'),
        modalBody: document.getElementById('modalBody'),
        modalClose: document.getElementById('modalClose'),
        sidebarToggle: document.getElementById('sidebarToggle'),
        sidebar: document.getElementById('sidebar')
    };

    // ===== Service Dashboard DOM Cache =====
    const serviceDom = {
        serviceKpiTotalValue: document.getElementById('serviceKpiTotalValue'),
        serviceKpiOpenValue: document.getElementById('serviceKpiOpenValue'),
        serviceKpiClosedValue: document.getElementById('serviceKpiClosedValue'),
        serviceTableBody: document.getElementById('serviceTableBody'),
        serviceRecordCount: document.getElementById('serviceRecordCount'),
        servicePageNumbers: document.getElementById('servicePageNumbers'),
        btnServicePrevPage: document.getElementById('btnServicePrevPage'),
        btnServiceNextPage: document.getElementById('btnServiceNextPage'),
        serviceFilterStatus: document.getElementById('serviceFilterStatus'),
        serviceFilterPriority: document.getElementById('serviceFilterPriority'),
        serviceFilterWarranty: document.getElementById('serviceFilterWarranty'),
        serviceFilterCustomer: document.getElementById('serviceFilterCustomer'),
        serviceFilterSubject: document.getElementById('serviceFilterSubject'),
        serviceFilterTechnician: document.getElementById('serviceFilterTechnician'),
        serviceFilterMachine: document.getElementById('serviceFilterMachine'),
        serviceFilterDateFrom: document.getElementById('serviceFilterDateFrom'),
        serviceFilterDateTo: document.getElementById('serviceFilterDateTo'),
        btnClearServiceFilters: document.getElementById('btnClearServiceFilters'),
        btnServiceExport: document.getElementById('btnServiceExport'),
        productionDashboard: document.getElementById('productionDashboard'),
        serviceDashboard: document.getElementById('serviceDashboard'),
        pageTitle: document.getElementById('pageTitle'),
        pageSubtitle: document.getElementById('pageSubtitle'),
        navDashboard: document.getElementById('nav-dashboard'),
        navService: document.getElementById('nav-service')
    };

    // ===== Utility Functions =====

    function todayStr() {
        return new Date().toISOString().split('T')[0];
    }

    function parseDate(str) {
        if (!str) return new Date(0);
        return new Date(str + 'T00:00:00');
    }

    function formatDate(str) {
        if (!str) return '—';
        const d = parseDate(str);
        if (isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function formatNum(n) {
        return Number(n).toLocaleString('en-IN');
    }

    /**
     * Extract main project code from full project string
     * Examples:
     *   "USAR-430-CF-139" → "USAR-430" (main project)
     *   "SERVICE PARTS" → "SERVICE PARTS" (no hyphen = main)
     *   "IJ-03-125" → "IJ-03" (main project)
     */
    function getMainProject(fullProject) {
        if (!fullProject || fullProject.trim() === '') return '—';

        const proj = fullProject.trim();

        // If no hyphens, it's already the main project
        if (!proj.includes('-')) return proj;

        // Extract first part before hyphen (main project code)
        // Examples: USAR-430, IJ-03, CB40-16K, etc.
        const parts = proj.split('-');

        // Handle cases like "USAR-530" where first two parts are main
        // Check common patterns
         if (parts[0].includes('USAR') || parts[0].includes('IJ') || parts[0].includes('RL') || parts[0].includes('TTR') || parts[0].includes('LSR') || parts[0].includes('RLS')) {
             return parts.slice(0, 2).join('-');
         }

         // For other patterns, return first part
         return parts[0];
     }

     function statusLabel(code) {
         if (!code) return 'Unknown';
         const c = code.trim();
         const map = { P: 'Planned', R: 'Released', L: 'Released', C: 'Closed' };
         return map[c] || 'Unknown';
     }

    function statusClass(code) {
        if (!code) return '';
        const c = code.trim();
        const map = { P: 'planned', R: 'released', L: 'closed', C: 'closed' };
        return map[c] || '';
    }

    function completionPct(planned, completed) {
        if (!planned || planned === 0) return 0;
        return Math.min(100, Math.round((completed / planned) * 100));
    }

    /**
     * Urgency logic (FIXED):
     * - Closed status → 'closed'
     * - CmpltQty >= PlannedQty → 'fulfilled' (NOT overdue, even if past due date)
     * - Past due date AND not fully completed → 'overdue'
     * - Due within DUE_SOON_DAYS → 'due-soon'
     * - Otherwise → 'on-track'
     */
     function getUrgency(row) {
         const status = (row.Status || '').trim();
         if (status === 'C') return 'closed';

        const planned = row.PlannedQty || 0;
        const completed = row.CmpltQty || 0;

        // Fully fulfilled — not overdue regardless of date
        if (planned > 0 && completed >= planned) return 'fulfilled';

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = parseDate(row.DueDate);

        if (due < today) return 'overdue';

        const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
        if (diff <= DUE_SOON_DAYS) return 'due-soon';

        return 'on-track';
    }

    function urgencyInfo(urgency) {
        const map = {
            'overdue':   { label: '🔴 Overdue',   class: 'overdue',      rowClass: 'row-overdue' },
            'due-soon':  { label: '🟡 Due Soon',  class: 'due-soon',     rowClass: 'row-due-soon' },
            'on-track':  { label: '🟢 On Track',  class: 'on-track',     rowClass: '' },
            'fulfilled': { label: '✅ Fulfilled',  class: 'fulfilled',    rowClass: 'row-fulfilled' },
            'closed':    { label: '— Closed',     class: 'closed-badge', rowClass: '' }
        };
        return map[urgency] || map['on-track'];
    }

    function progressColorClass(pct) {
        if (pct >= 100) return 'full';
        if (pct >= 70) return 'high';
        if (pct >= 30) return 'mid';
        return 'low';
    }

    // ===== Data Loading =====

    async function loadData() {
         state.loading = true;
         showLoadingState();

         // Fetch real data from SAP B1
         const rawData = await fetchProductionOrders();

         state.data = rawData.map(row => ({
             ...row,
             _urgency: getUrgency(row),
             _completionPct: completionPct(row.PlannedQty, row.CmpltQty)
         }));


         state.loading = false;
         applyFilters();
     }

    function showLoadingState() {
        dom.tableBody.innerHTML = `
            <tr>
                <td colspan="10">
                    <div class="empty-state">
                        <div class="loading-spinner"></div>
                        <h3>Loading production orders...</h3>
                        <p>Connecting to SAP Business One database</p>
                    </div>
                </td>
            </tr>`;
    }

     function applyFilters() {
         const f = state.filters;
         let data = [...state.data];

         // Status filter
         if (f.status !== 'all') {
             data = data.filter(r => (r.Status || '').trim() === f.status);
         }

        // Item code / product name / project search
        if (f.itemCode.trim()) {
            const q = f.itemCode.trim().toLowerCase();
            data = data.filter(r =>
                (r.ItemCode || '').toLowerCase().includes(q) ||
                (r.ProdName || '').toLowerCase().includes(q) ||
                (r.Project || '').toLowerCase().includes(q)
            );
        }

        // Date range
        if (f.dateFrom) {
            const from = parseDate(f.dateFrom);
            data = data.filter(r => parseDate(r[f.dateType]) >= from);
        }
        if (f.dateTo) {
            const to = parseDate(f.dateTo);
            data = data.filter(r => parseDate(r[f.dateType]) <= to);
        }

        // Urgency
        if (f.urgency !== 'all') {
            data = data.filter(r => r._urgency === f.urgency);
        }

        data = sortData(data);
        state.filteredData = data;
        state.currentPage = 1;

        updateKPIs();
        renderTable();
        renderPagination();
        updateRecordCount();
    }

    function sortData(data) {
        const { key, direction } = state.sort;
        const dir = direction === 'asc' ? 1 : -1;

        return data.sort((a, b) => {
            let va = a[key], vb = b[key];

            if (['DueDate', 'PostDate', 'CloseDate'].includes(key)) {
                va = parseDate(va).getTime();
                vb = parseDate(vb).getTime();
            } else if (typeof va === 'number') {
                // already numbers
            } else if (key === 'Status') {
                const order = { P: 0, R: 1, L: 2, C: 3 };
                va = order[(va || '').trim()] ?? 4;
                vb = order[(vb || '').trim()] ?? 4;
            } else {
                va = String(va || '').toLowerCase();
                vb = String(vb || '').toLowerCase();
            }

            if (va < vb) return -1 * dir;
            if (va > vb) return 1 * dir;
            return 0;
        });
    }

    // ===== KPIs =====

     function updateKPIs() {
          // Filter to only orders with projects (exclude components without project assignment)
          const allWithProject = state.data.filter(r => r.Project && r.Project.trim());

          // Group by project to count DISTINCT projects only
          const projectMap = new Map();
          allWithProject.forEach(order => {
              const projectKey = order.Project.trim();
              if (!projectMap.has(projectKey)) {
                  projectMap.set(projectKey, {
                      project: projectKey,
                      orders: []
                  });
              }
              projectMap.get(projectKey).orders.push(order);
          });

          // Calculate project-level metrics
          const projects = Array.from(projectMap.values());
          const total = projects.length;

          // Count projects by urgency status
          // For each project, determine its overall status based on its orders
          let overdue = 0, fulfilled = 0, onTrack = 0;

          projects.forEach(proj => {
              const hasOverdueOrder = proj.orders.some(o => o._urgency === 'overdue');
              const allFulfilled = proj.orders.every(o => o._urgency === 'fulfilled');

              if (hasOverdueOrder) {
                  overdue++;
              } else if (allFulfilled) {
                  fulfilled++;
              } else {
                  onTrack++;
              }
          });

          animateCounter(dom.kpiTotalValue, total);
          animateCounter(dom.kpiReleasedValue, overdue);
          animateCounter(dom.kpiClosedValue, fulfilled);
          animateCounter(dom.kpiOverdueValue, onTrack);

         const totalPlanned = allWithProject.reduce((s, r) => s + (r.PlannedQty || 0), 0);
         const totalCompleted = allWithProject.reduce((s, r) => s + (r.CmpltQty || 0), 0);
         const pct = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;

         dom.overallProgressValue.textContent = pct + '%';
         dom.overallProgressFill.style.width = pct + '%';
         dom.progressPlanned.textContent = `Planned: ${formatNum(totalPlanned)}`;
         dom.progressCompleted.textContent = `Completed: ${formatNum(totalCompleted)}`;
     }

    function animateCounter(el, target) {
        const start = parseInt(el.textContent.replace(/,/g, '')) || 0;
        if (start === target) { el.textContent = formatNum(target); return; }
        const duration = 600;
        const startTime = performance.now();

        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(start + (target - start) * eased);
            el.textContent = formatNum(current);
            if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    // ===== Table Rendering =====
    // Columns: Doc#, Product Name, Project, Status, Planned, Completed, Progress, Due Date, Cmpl Date, Urgency

     function renderTable() {
         const start = (state.currentPage - 1) * ROWS_PER_PAGE;
         const pageData = state.filteredData.slice(start, start + ROWS_PER_PAGE);


         if (state.data.length === 0 && !state.loading) {
            dom.tableBody.innerHTML = `
                <tr><td colspan="10">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        <h3>Could not load data</h3>
                        <p>Check your database connection in .env and restart the server.</p>
                    </div>
                </td></tr>`;
            return;
        }

        if (pageData.length === 0) {
            dom.tableBody.innerHTML = `
                <tr><td colspan="10">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
                            <rect x="9" y="3" width="6" height="4" rx="1"/>
                            <line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/>
                        </svg>
                        <h3>No production orders found</h3>
                        <p>Try adjusting your filters to see results.</p>
                    </div>
                </td></tr>`;
            return;
        }

        const fragment = document.createDocumentFragment();

        pageData.forEach(row => {
            const ur = urgencyInfo(row._urgency);
            const pct = row._completionPct;
            const pctColor = progressColorClass(pct);

            const tr = document.createElement('tr');
            tr.className = ur.rowClass;
            tr.dataset.docEntry = row.DocEntry;

             tr.innerHTML = `
                 <td class="col-docnum"><strong style="color:var(--text-primary)">${row.DocNum}</strong></td>
                 <td class="col-prodname" title="${row.Project || '(No Project)'}">
                     <div class="prod-cell">
                         <span class="prod-name">${row.Project || '(No Project)'}</span>
                         <span class="prod-itemcode">${row.ItemCode}</span>
                     </div>
                 </td>
                 <td class="col-status"><span class="status-badge ${statusClass(row.Status)}">${statusLabel(row.Status)}</span></td>
                <td class="col-qty" style="text-align:right">${formatNum(row.PlannedQty)}</td>
                <td class="col-qty" style="text-align:right">${formatNum(row.CmpltQty)}</td>
                <td class="col-progress">
                    <div class="cell-progress">
                        <div class="cell-progress-bar">
                            <div class="cell-progress-fill ${pctColor}" style="width:${pct}%"></div>
                        </div>
                        <span class="cell-progress-text">${pct}%</span>
                    </div>
                </td>
                <td class="col-date">${formatDate(row.DueDate)}</td>
                <td class="col-date">${formatDate(row.CloseDate)}</td>
                <td class="col-urgency"><span class="urgency-badge ${ur.class}">${ur.label}</span></td>
            `;

            tr.addEventListener('click', () => openDetail(row));
            fragment.appendChild(tr);
        });

        dom.tableBody.innerHTML = '';
        dom.tableBody.appendChild(fragment);
    }

    // ===== Pagination =====

    function renderPagination() {
        const totalPages = Math.ceil(state.filteredData.length / ROWS_PER_PAGE) || 1;
        dom.btnPrevPage.disabled = state.currentPage <= 1;
        dom.btnNextPage.disabled = state.currentPage >= totalPages;

        dom.pageNumbers.innerHTML = '';
        const maxVisible = 7;
        let startPage = Math.max(1, state.currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            const btn = document.createElement('button');
            btn.className = 'page-num' + (i === state.currentPage ? ' active' : '');
            btn.textContent = i;
            btn.addEventListener('click', () => {
                state.currentPage = i;
                renderTable();
                renderPagination();
            });
            dom.pageNumbers.appendChild(btn);
        }
    }

    function updateRecordCount() {
        const count = state.filteredData.length;
        dom.recordCount.textContent = `${count} record${count !== 1 ? 's' : ''}`;
    }

    // ===== Detail Modal =====

    async function openDetail(row) {
        const ur = urgencyInfo(row._urgency);
        const pct = row._completionPct;
        const pctDisplayColor = pct >= 70 ? 'var(--green-500)' : pct >= 30 ? 'var(--amber-500)' : 'var(--red-500)';
        const fillGradient = pct >= 100
            ? 'linear-gradient(90deg, var(--green-500), var(--green-600))'
            : pct >= 70 ? 'var(--green-500)' : pct >= 30 ? 'var(--amber-500)' : 'var(--red-500)';

        dom.modalTitle.textContent = `Production Order #${row.DocNum}`;

        // Build main info
        let html = `
            <div class="detail-grid">
                <div class="detail-item">
                    <span class="detail-label">Doc Number</span>
                    <span class="detail-value">${row.DocNum}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Item Code</span>
                    <span class="detail-value" style="color:var(--blue-500)">${row.ItemCode}</span>
                </div>
                <div class="detail-item full-width">
                    <span class="detail-label">Product Name</span>
                    <span class="detail-value">${row.ProdName}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Status</span>
                    <span class="detail-value"><span class="status-badge ${statusClass(row.Status)}">${statusLabel(row.Status)}</span></span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Urgency</span>
                    <span class="detail-value"><span class="urgency-badge ${ur.class}">${ur.label}</span></span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Planned Quantity</span>
                    <span class="detail-value">${formatNum(row.PlannedQty)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Completed Quantity</span>
                    <span class="detail-value">${formatNum(row.CmpltQty)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Rejected Quantity</span>
                    <span class="detail-value" style="color:var(--red-500)">${formatNum(row.RjctQty)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Warehouse</span>
                    <span class="detail-value">${row.Warehouse || '—'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Project</span>
                    <span class="detail-value">${row.Project || '—'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Posting Date</span>
                    <span class="detail-value">${formatDate(row.PostDate)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Start Date</span>
                    <span class="detail-value">${formatDate(row.StartDate)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Due Date</span>
                    <span class="detail-value">${formatDate(row.DueDate)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Completion Date</span>
                    <span class="detail-value" style="color:var(--green-500)">${formatDate(row.CloseDate)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Priority</span>
                    <span class="detail-value">${row.Priority}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Cost</span>
                    <span class="detail-value" style="color:var(--blue-500)">${formatNum(row.Cost)}</span>
                </div>
                <div class="detail-item full-width">
                    <span class="detail-label">Remarks</span>
                    <span class="detail-value">${row.Remarks || '—'}</span>
                </div>
            </div>
            <div class="detail-progress">
                <div class="detail-progress-header">
                    <span class="detail-progress-label">Completion Progress</span>
                    <span class="detail-progress-pct" style="color:${pctDisplayColor}">${pct}%</span>
                </div>
                <div class="detail-progress-track">
                    <div class="detail-progress-fill" style="width:${pct}%;background:${fillGradient}"></div>
                </div>
            </div>
        `;

        // Show modal immediately with order info, then load components and timeline async
        dom.modalBody.innerHTML = html + `
            <div id="timelineSection" style="margin-top:20px;padding-top:18px;border-top:1px solid var(--border-color)">
                <div style="display:flex;align-items:center;gap:8px;color:var(--text-muted);font-size:0.85rem">
                    <div class="loading-spinner" style="width:20px;height:20px;border-width:2px;margin:0"></div>
                    Loading progress timeline...
                </div>
            </div>
            <div id="componentsSection" style="margin-top:20px;padding-top:18px;border-top:1px solid var(--border-color)">
                <div style="display:flex;align-items:center;gap:8px;color:var(--text-muted);font-size:0.85rem">
                    <div class="loading-spinner" style="width:20px;height:20px;border-width:2px;margin:0"></div>
                    Loading components...
                </div>
            </div>
        `;
        dom.detailModal.classList.add('open');

        // Fetch progress timeline and BOM components async
        try {
            const timelineData = await fetch(`/api/progress-timeline/${row.DocEntry}`).then(r => r.json());
            const timelineSection = document.getElementById('timelineSection');
            if (timelineSection && timelineData.success) {
                const events = timelineData.data.timeline || [];
                timelineSection.innerHTML = `
                    <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:16px;color:var(--text-primary)">
                        📊 Progress Timeline - What's Been Done
                    </h4>
                    <div style="display:grid;gap:12px">
                        ${events.map((evt, i) => `
                            <div style="display:flex;gap:12px;align-items:flex-start">
                                <div style="font-size:1.2rem;min-width:24px;text-align:center">${evt.icon}</div>
                                <div style="flex:1">
                                    <div style="font-weight:600;color:var(--text-primary);font-size:0.9rem">${evt.event}</div>
                                    <div style="color:var(--text-secondary);font-size:0.85rem">${evt.date}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    ${timelineData.data.components && timelineData.data.components.length > 0 ? `
                        <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border-color)">
                            <h5 style="font-size:0.85rem;font-weight:600;margin-bottom:10px;color:var(--text-muted)">Component Progress</h5>
                            <div style="display:grid;gap:8px">
                                ${timelineData.data.components.map((comp, i) => `
                                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;background:var(--bg-surface);border-radius:4px;font-size:0.85rem">
                                        <span style="color:var(--text-secondary)">${comp.ItemCode}: ${comp.ItemName}</span>
                                        <span style="font-weight:600;color:${comp.IssuedPct === 100 ? 'var(--green-500)' : comp.IssuedPct > 0 ? 'var(--amber-500)' : 'var(--red-500)'}">${comp.IssuedPct}%</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                `;
            }
        } catch (err) {
            console.error('Error fetching timeline:', err);
            const timelineSection = document.getElementById('timelineSection');
            if (timelineSection) {
                timelineSection.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">Could not load progress timeline</p>`;
            }
        }

        // Fetch BOM components async
        const detail = await fetchOrderDetail(row.DocEntry);
        const compSection = document.getElementById('componentsSection');
        if (!compSection) return;

        if (detail && detail.components && detail.components.length > 0) {
            compSection.innerHTML = `
                <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:12px;color:var(--text-primary)">
                    Components (BOM) — ${detail.components.length} items
                </h4>
                <div style="overflow-x:auto;border-radius:var(--radius-md);border:1px solid var(--border-color)">
                    <table style="width:100%;border-collapse:collapse;font-size:0.82rem">
                        <thead>
                            <tr style="background:var(--bg-surface)">
                                <th style="padding:8px 12px;text-align:left;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">#</th>
                                <th style="padding:8px 12px;text-align:left;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">Item Code</th>
                                <th style="padding:8px 12px;text-align:left;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">Description</th>
                                <th style="padding:8px 12px;text-align:right;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">Planned</th>
                                <th style="padding:8px 12px;text-align:right;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">Issued</th>
                                <th style="padding:8px 12px;text-align:left;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border-color)">Warehouse</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${detail.components.map((c, i) => `
                                <tr style="border-bottom:1px solid var(--border-subtle)">
                                    <td style="padding:8px 12px;color:var(--text-muted)">${i + 1}</td>
                                    <td style="padding:8px 12px;color:var(--blue-500)">${c.ItemCode}</td>
                                    <td style="padding:8px 12px;color:var(--text-secondary)">${c.ItemName || ''}</td>
                                    <td style="padding:8px 12px;text-align:right;color:var(--text-secondary)">${formatNum(c.PlannedQty || 0)}</td>
                                    <td style="padding:8px 12px;text-align:right;color:var(--text-secondary)">${formatNum(c.IssuedQty || 0)}</td>
                                    <td style="padding:8px 12px;color:var(--text-muted)">${c.wareHouse || ''}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            compSection.innerHTML = `
                <p style="font-size:0.85rem;color:var(--text-muted)">No BOM components found for this order.</p>
            `;
        }
    }

    function closeModal() {
        if (dom.detailModal) {
            dom.detailModal.classList.remove('open');
            dom.detailModal.style.display = 'none';
        }
    }

    // ===== CSV Export =====

    function exportCSV() {
        const headers = [
            'DocNum', 'ItemCode', 'ProductName', 'Project', 'Status', 'PlannedQty',
            'CompletedQty', 'Completion%', 'DueDate', 'CompletionDate', 'Urgency', 'Warehouse', 'Remarks'
        ];

        const rows = state.filteredData.map(r => [
            r.DocNum,
            r.ItemCode,
            `"${(r.ProdName || '').replace(/"/g, '""')}"`,
            `"${(r.Project || '').replace(/"/g, '""')}"`,
            statusLabel(r.Status),
            r.PlannedQty,
            r.CmpltQty,
            r._completionPct + '%',
            r.DueDate,
            r.CloseDate || '',
            urgencyInfo(r._urgency).label.replace(/[🔴🟡🟢✅]/g, '').trim(),
            r.Warehouse,
            `"${(r.Remarks || '').replace(/"/g, '""')}"`
        ]);

        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `production_orders_${todayStr()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ===== Sorting =====

    function handleSort(key) {
        if (state.sort.key === key) {
            state.sort.direction = state.sort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            state.sort.key = key;
            state.sort.direction = 'asc';
        }

        document.querySelectorAll('.data-table th.sortable').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sort === state.sort.key) {
                th.classList.add(state.sort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });

        state.filteredData = sortData(state.filteredData);
        state.currentPage = 1;
        renderTable();
        renderPagination();
    }

    // ===== Event Listeners =====

    function bindEvents() {
        dom.filterStatus.addEventListener('change', () => {
            state.filters.status = dom.filterStatus.value;
            applyFilters();
        });

        let debounceTimer;
        dom.filterItemCode.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                state.filters.itemCode = dom.filterItemCode.value;
                applyFilters();
            }, 250);
        });

        dom.filterDateFrom.addEventListener('change', () => {
            state.filters.dateFrom = dom.filterDateFrom.value;
            applyFilters();
        });

        dom.filterDateTo.addEventListener('change', () => {
            state.filters.dateTo = dom.filterDateTo.value;
            applyFilters();
        });

        dom.filterDateType.addEventListener('change', () => {
            state.filters.dateType = dom.filterDateType.value;
            applyFilters();
        });

        dom.filterUrgency.addEventListener('change', () => {
            state.filters.urgency = dom.filterUrgency.value;
            applyFilters();
        });

        dom.btnClearFilters.addEventListener('click', () => {
            state.filters = {
                status: 'all', itemCode: '', dateFrom: '', dateTo: '',
                dateType: 'DueDate', urgency: 'all'
            };
            dom.filterStatus.value = 'all';
            dom.filterItemCode.value = '';
            dom.filterDateFrom.value = '';
            dom.filterDateTo.value = '';
            dom.filterDateType.value = 'DueDate';
            dom.filterUrgency.value = 'all';
            applyFilters();
        });

        dom.btnRefresh.addEventListener('click', async () => {
            dom.btnRefresh.classList.add('spinning');
            await loadData();
            updateTimestamp();
            dom.btnRefresh.classList.remove('spinning');
        });

        dom.btnExport.addEventListener('click', exportCSV);

        document.querySelectorAll('.data-table th.sortable').forEach(th => {
            th.addEventListener('click', () => handleSort(th.dataset.sort));
        });

        dom.btnPrevPage.addEventListener('click', () => {
            if (state.currentPage > 1) {
                state.currentPage--;
                renderTable();
                renderPagination();
            }
        });

        dom.btnNextPage.addEventListener('click', () => {
            const totalPages = Math.ceil(state.filteredData.length / ROWS_PER_PAGE);
            if (state.currentPage < totalPages) {
                state.currentPage++;
                renderTable();
                renderPagination();
            }
        });

        dom.modalClose.addEventListener('click', closeModal);
        dom.detailModal.addEventListener('click', (e) => {
            if (e.target === dom.detailModal) {
                closeModal();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dom.detailModal.classList.contains('open')) closeModal();
        });

        dom.sidebarToggle.addEventListener('click', () => {
            dom.sidebar.classList.toggle('open');
            toggleOverlay();
        });

        // ===== Service Dashboard Navigation =====
        serviceDom.navDashboard?.addEventListener('click', (e) => {
            e.preventDefault();
            switchView('production');
        });

        serviceDom.navService?.addEventListener('click', (e) => {
            e.preventDefault();
            switchView('service');
        });

        // ===== Service Data Filters =====
        serviceDom.serviceFilterStatus?.addEventListener('change', applyServiceFilters);
        serviceDom.serviceFilterPriority?.addEventListener('change', applyServiceFilters);
        serviceDom.serviceFilterWarranty?.addEventListener('change', applyServiceFilters);
        serviceDom.serviceFilterCustomer?.addEventListener('input', applyServiceFilters);
        serviceDom.serviceFilterSubject?.addEventListener('input', applyServiceFilters);
        serviceDom.serviceFilterTechnician?.addEventListener('input', applyServiceFilters);
        serviceDom.serviceFilterMachine?.addEventListener('input', applyServiceFilters);
        serviceDom.serviceFilterDateFrom?.addEventListener('change', applyServiceFilters);
        serviceDom.serviceFilterDateTo?.addEventListener('change', applyServiceFilters);

        serviceDom.btnClearServiceFilters?.addEventListener('click', clearServiceFilters);
        serviceDom.btnServiceExport?.addEventListener('click', exportServiceCSV);

        serviceDom.btnServicePrevPage?.addEventListener('click', () => {
            if (serviceState.currentPage > 1) {
                serviceState.currentPage--;
                renderServiceTable();
                renderServicePagination();
            }
        });

        serviceDom.btnServiceNextPage?.addEventListener('click', () => {
            const totalPages = Math.ceil(serviceState.filteredData.length / ROWS_PER_PAGE);
            if (serviceState.currentPage < totalPages) {
                serviceState.currentPage++;
                renderServiceTable();
                renderServicePagination();
            }
        });

        document.querySelectorAll('#serviceDataTable th.sortable').forEach(th => {
            th.addEventListener('click', () => handleServiceSort(th.dataset.sort));
        });
    }

    function toggleOverlay() {
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
            overlay.addEventListener('click', () => {
                dom.sidebar.classList.remove('open');
                overlay.classList.remove('visible');
            });
        }
        overlay.classList.toggle('visible', dom.sidebar.classList.contains('open'));
    }

    function updateTimestamp() {
        const now = new Date();
        const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        const date = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        dom.lastUpdated.querySelector('span').textContent = `Updated: ${date} ${time}`;
    }

    // ===== Init =====

    async function init() {
        bindEvents();
        updateTimestamp();
        await loadData();

        const initialSortHeader = document.querySelector(`th[data-sort="${state.sort.key}"]`);
        if (initialSortHeader) initialSortHeader.classList.add('sort-desc');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ===== Service Dashboard Functions =====

    function switchView(view) {
        serviceState.currentView = view;

        // Update navigation
        if (serviceDom.navDashboard && serviceDom.navService) {
            serviceDom.navDashboard.classList.toggle('active', view === 'production');
            serviceDom.navService.classList.toggle('active', view === 'service');
        }

        // Update dashboards visibility
        if (serviceDom.productionDashboard) {
            serviceDom.productionDashboard.style.display = view === 'production' ? 'block' : 'none';
        }
        if (serviceDom.serviceDashboard) {
            serviceDom.serviceDashboard.style.display = view === 'service' ? 'block' : 'none';
        }

        // Update page title
        if (serviceDom.pageTitle) {
            serviceDom.pageTitle.textContent = view === 'production' ? 'Production Orders' : 'Service Calls';
        }
        if (serviceDom.pageSubtitle) {
            serviceDom.pageSubtitle.textContent = view === 'production' ? 'OWOR Table Dashboard' : 'OSCL Service Call Dashboard';
        }

        // Load data if needed
        if (view === 'service' && serviceState.data.length === 0) {
            loadServiceData();
        }
    }

    async function loadServiceData() {
        try {
            serviceState.loading = true;
            const response = await fetch('/api/service-calls');
            const result = await response.json();

            if (result.success) {
                serviceState.data = result.data || [];
                serviceState.filteredData = [...serviceState.data];
                await updateServiceKPIs();
                renderServiceTable();
                renderServicePagination();
            }
        } catch (err) {
            console.error('Error loading service data:', err);
            alert('Failed to load service calls data');
        } finally {
            serviceState.loading = false;
        }
    }

    async function updateServiceKPIs() {
        try {
            const response = await fetch('/api/service-calls/kpi');
            const result = await response.json();

             if (result.success && result.data) {
                 const kpi = result.data;
                 if (serviceDom.serviceKpiTotalValue) serviceDom.serviceKpiTotalValue.textContent = kpi.TotalCalls || 0;
                 if (serviceDom.serviceKpiOpenValue) serviceDom.serviceKpiOpenValue.textContent = kpi.OpenCalls || 0;
                 if (serviceDom.serviceKpiClosedValue) serviceDom.serviceKpiClosedValue.textContent = kpi.ClosedCalls || 0;
             }
        } catch (err) {
            console.error('Error loading service KPIs:', err);
        }
    }

    function applyServiceFilters() {
        // Capture filter values from DOM
        serviceState.filters.status = serviceDom.serviceFilterStatus?.value || 'all';
        serviceState.filters.priority = serviceDom.serviceFilterPriority?.value || 'all';
        serviceState.filters.warranty = serviceDom.serviceFilterWarranty?.value || 'all';
        serviceState.filters.customer = serviceDom.serviceFilterCustomer?.value || '';
        serviceState.filters.subject = serviceDom.serviceFilterSubject?.value || '';
        serviceState.filters.technician = serviceDom.serviceFilterTechnician?.value || '';
        serviceState.filters.machine = serviceDom.serviceFilterMachine?.value || '';
        serviceState.filters.dateFrom = serviceDom.serviceFilterDateFrom?.value || '';
        serviceState.filters.dateTo = serviceDom.serviceFilterDateTo?.value || '';

        serviceState.currentPage = 1;

        serviceState.filteredData = serviceState.data.filter(call => {
            // Status filter
            if (serviceState.filters.status !== 'all' && call.StatusName !== serviceState.filters.status) {
                return false;
            }

            // Priority filter
            if (serviceState.filters.priority !== 'all' && call.PriorityName !== serviceState.filters.priority) {
                return false;
            }

            // Warranty filter
            if (serviceState.filters.warranty !== 'all' && call.WarrantyStatus !== serviceState.filters.warranty) {
                return false;
            }

            // Customer search
            if (serviceState.filters.customer) {
                const customerLower = (call.custmrName || '').toLowerCase();
                if (!customerLower.includes(serviceState.filters.customer.toLowerCase())) {
                    return false;
                }
            }

            // Subject search
            if (serviceState.filters.subject) {
                const subjectLower = (call.subject || '').toLowerCase();
                if (!subjectLower.includes(serviceState.filters.subject.toLowerCase())) {
                    return false;
                }
            }

            // Technician search
            if (serviceState.filters.technician) {
                const techLower = (call.technicianName || '').toLowerCase();
                if (!techLower.includes(serviceState.filters.technician.toLowerCase())) {
                    return false;
                }
            }

            // Machine search
            if (serviceState.filters.machine) {
                const machineLower = (call.itemName || call.itemCode || '').toLowerCase();
                if (!machineLower.includes(serviceState.filters.machine.toLowerCase())) {
                    return false;
                }
            }

            // Date range
            if (serviceState.filters.dateFrom) {
                const callDate = new Date(call.createDate);
                const fromDate = new Date(serviceState.filters.dateFrom);
                if (callDate < fromDate) return false;
            }

            if (serviceState.filters.dateTo) {
                const callDate = new Date(call.createDate);
                const toDate = new Date(serviceState.filters.dateTo);
                toDate.setHours(23, 59, 59, 999);
                if (callDate > toDate) return false;
            }

            return true;
        });

        // Sort the filtered data
        if (serviceState.sort.key) {
            serviceState.filteredData.sort((a, b) => {
                const aVal = a[serviceState.sort.key];
                const bVal = b[serviceState.sort.key];

                const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
                return serviceState.sort.direction === 'asc' ? comparison : -comparison;
            });
        }

        renderServiceTable();
        renderServicePagination();
    }

    function clearServiceFilters() {
        serviceState.filters = {
            status: 'all',
            priority: 'all',
            warranty: 'all',
            customer: '',
            subject: '',
            technician: '',
            machine: '',
            dateFrom: '',
            dateTo: ''
        };
        serviceState.currentPage = 1;

        if (serviceDom.serviceFilterStatus) serviceDom.serviceFilterStatus.value = 'all';
        if (serviceDom.serviceFilterPriority) serviceDom.serviceFilterPriority.value = 'all';
        if (serviceDom.serviceFilterWarranty) serviceDom.serviceFilterWarranty.value = 'all';
        if (serviceDom.serviceFilterCustomer) serviceDom.serviceFilterCustomer.value = '';
        if (serviceDom.serviceFilterSubject) serviceDom.serviceFilterSubject.value = '';
        if (serviceDom.serviceFilterTechnician) serviceDom.serviceFilterTechnician.value = '';
        if (serviceDom.serviceFilterMachine) serviceDom.serviceFilterMachine.value = '';
        if (serviceDom.serviceFilterDateFrom) serviceDom.serviceFilterDateFrom.value = '';
        if (serviceDom.serviceFilterDateTo) serviceDom.serviceFilterDateTo.value = '';

        serviceState.filteredData = [...serviceState.data];
        renderServiceTable();
        renderServicePagination();
    }

     function renderServiceTable() {
         const start = (serviceState.currentPage - 1) * ROWS_PER_PAGE;
         const end = start + ROWS_PER_PAGE;
         const pageData = serviceState.filteredData.slice(start, end);

         if (!serviceDom.serviceTableBody) return;

         serviceDom.serviceTableBody.innerHTML = pageData.map(call => {
             const priorityColor = {
                 'High': '#ef4444',
                 'Medium': '#f59e0b',
                 'Low': '#10b981'
             }[call.PriorityName] || '#6b7280';

             const statusColor = {
                 'Open': '#ef4444',
                 'Closed': '#10b981',
                 'Pending': '#f59e0b'
             }[call.StatusName] || '#6b7280';

             const warrantyColor = call.WarrantyStatus === 'Under Warranty' ? '#10b981' : '#ef4444';

              return `
                   <tr class="data-row" style="cursor: pointer;" onclick="viewServiceCallDetail(${call.callID})">
                       <td class="col-id"><strong>${call.callID}</strong></td>
                       <td class="col-customer" title="${call.custmrName}">${call.custmrName || '—'}</td>
                       <td class="col-machine">${call.itemName || call.itemCode || '—'}</td>
                       <td class="col-status">
                           <span class="badge" style="background-color: ${statusColor}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500;">
                               ${call.StatusName}
                           </span>
                       </td>
                       <td class="col-priority">
                           <span class="badge" style="background-color: ${priorityColor}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500;">
                               ${call.PriorityName}
                           </span>
                       </td>
                       <td class="col-warranty">
                           <span class="badge" style="background-color: ${warrantyColor}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500;">
                               ${call.WarrantyStatus}
                           </span>
                       </td>
                       <td class="col-technician">${call.technicianName || '—'}</td>
                       <td class="col-date">${formatDate(call.createDate)}</td>
                   </tr>
               `;
         }).join('');

         if (serviceDom.serviceRecordCount) {
             serviceDom.serviceRecordCount.textContent = `${serviceState.filteredData.length} records`;
         }
     }

    function renderServicePagination() {
        const totalPages = Math.ceil(serviceState.filteredData.length / ROWS_PER_PAGE);

        if (serviceDom.btnServicePrevPage) {
            serviceDom.btnServicePrevPage.disabled = serviceState.currentPage === 1;
        }
        if (serviceDom.btnServiceNextPage) {
            serviceDom.btnServiceNextPage.disabled = serviceState.currentPage === totalPages;
        }

        if (serviceDom.servicePageNumbers) {
            let html = '';
            const maxPages = 5;
            let startPage = Math.max(1, serviceState.currentPage - 2);
            let endPage = Math.min(totalPages, startPage + maxPages - 1);
            if (endPage - startPage + 1 < maxPages) {
                startPage = Math.max(1, endPage - maxPages + 1);
            }

            for (let i = startPage; i <= endPage; i++) {
                html += `
                    <button class="page-number ${i === serviceState.currentPage ? 'active' : ''}" 
                            onclick="goToServicePage(${i})">${i}</button>
                `;
            }
            serviceDom.servicePageNumbers.innerHTML = html;
        }
    }

    function handleServiceSort(key) {
        if (serviceState.sort.key === key) {
            serviceState.sort.direction = serviceState.sort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            serviceState.sort.key = key;
            serviceState.sort.direction = 'desc';
        }

        serviceState.currentPage = 1;
        applyServiceFilters();
    }

    function exportServiceCSV() {
        const headers = ['Call #', 'Subject', 'Customer', 'Machine', 'Technician', 'Status', 'Priority', 'Warranty', 'Created Date', 'Closed Date'];
        const rows = serviceState.filteredData.map(call => [
            call.callID,
            call.subject || '',
            call.custmrName || '',
            call.itemName || call.itemCode || '',
            call.technicianName || '',
            call.StatusName,
            call.PriorityName,
            call.WarrantyStatus,
            formatDate(call.createDate),
            formatDate(call.closeDate)
        ]);

        const csv = [headers, ...rows].map(row =>
            row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ).join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `service-calls-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    }

    // Global functions for onclick handlers
    window.goToServicePage = (page) => {
        serviceState.currentPage = page;
        renderServiceTable();
        renderServicePagination();
    };

     window.viewServiceCallDetail = async (callID) => {
         const call = serviceState.data.find(c => c.callID === callID);
         if (!call) return;

         let html = `
             <div style="line-height: 1.8; font-size: 0.95rem; color: var(--text-primary);">
                 <!-- Call Header -->
                 <div style="background: linear-gradient(135deg, var(--blue-500) 0%, var(--blue-600) 100%); color: white; padding: 24px; border-radius: 8px; margin-bottom: 20px;">
                     <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px;">
                         <div>
                             <div style="font-size: 0.9rem; opacity: 0.9; margin-bottom: 4px;">Call ID</div>
                             <div style="font-size: 1.6rem; font-weight: 700;">#${call.callID}</div>
                         </div>
                         <div>
                             <div style="font-size: 0.9rem; opacity: 0.9; margin-bottom: 4px;">Status</div>
                             <div style="font-size: 1.2rem; font-weight: 600; background: ${call.StatusName === 'Open' ? '#ef4444' : call.StatusName === 'Closed' ? '#10b981' : '#f59e0b'}; color: white; padding: 6px 12px; border-radius: 4px; display: inline-block;">
                                 ${call.StatusName}
                             </div>
                         </div>
                         <div>
                             <div style="font-size: 0.9rem; opacity: 0.9; margin-bottom: 4px;">Priority</div>
                             <div style="font-size: 1rem; font-weight: 600; background: ${call.PriorityName === 'High' ? '#ef4444' : call.PriorityName === 'Medium' ? '#f59e0b' : '#10b981'}; color: white; padding: 6px 12px; border-radius: 4px; display: inline-block;">
                                 ${call.PriorityName}
                             </div>
                         </div>
                     </div>
                 </div>

                 <!-- Basic Information -->
                 <h4 style="margin: 0 0 15px 0; color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; font-size: 1rem;">📋 Basic Information</h4>
                 <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                     <div style="background: var(--bg-surface); padding: 12px; border-left: 3px solid var(--blue-500); border-radius: 4px;">
                         <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Customer</div>
                         <div style="font-weight: 600; color: var(--text-primary);">${call.custmrName || '—'}</div>
                         <div style="font-size: 0.85rem; color: var(--text-secondary);">${call.customer || '—'}</div>
                     </div>
                     <div style="background: var(--bg-surface); padding: 12px; border-left: 3px solid var(--green-500); border-radius: 4px;">
                         <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Machine</div>
                         <div style="font-weight: 600; color: var(--text-primary);">${call.itemName || call.itemCode || '—'}</div>
                     </div>
                     <div style="background: var(--bg-surface); padding: 12px; border-left: 3px solid var(--amber-500); border-radius: 4px;">
                         <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Warranty Status</div>
                         <div style="font-weight: 600; color: ${call.WarrantyStatus === 'Under Warranty' ? 'var(--green-500)' : 'var(--red-500)'};">
                             ${call.WarrantyStatus}
                         </div>
                     </div>
                 </div>

                  <!-- Subject -->
                  <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">📌 Subject</h4>
                  <div style="background: var(--bg-surface); padding: 15px; border-left: 4px solid var(--blue-500); border-radius: 4px; margin-bottom: 20px; font-weight: 600; color: var(--text-primary);">
                      ${call.subject || '—'}
                  </div>

                  <!-- Problem Statement -->
                  <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">🔧 Problem Statement</h4>
                  <div style="background: var(--bg-surface); padding: 15px; border-left: 4px solid var(--blue-500); border-radius: 4px; margin-bottom: 20px; color: var(--text-secondary); white-space: pre-wrap; word-wrap: break-word; line-height: 1.6;">
                      ${call.problemTypName || '—'}
                  </div>

                  <!-- Resolution -->
                 ${call.resolution ? `
                     <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">✅ Resolution</h4>
                     <div style="background: rgba(34, 197, 94, 0.1); padding: 15px; border-left: 4px solid var(--green-500); border-radius: 4px; margin-bottom: 20px; color: var(--green-500); white-space: pre-wrap; word-wrap: break-word; line-height: 1.6;">
                         ${call.resolution}
                     </div>
                 ` : ''}

                  <!-- Remarks -->
                  ${call.remarks ? `
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">📝 Remarks</h4>
                      <div style="background: rgba(251, 191, 36, 0.1); padding: 15px; border-left: 4px solid var(--amber-500); border-radius: 4px; margin-bottom: 20px; color: var(--amber-500); white-space: pre-wrap; word-wrap: break-word; line-height: 1.6;">
                          ${call.remarks}
                      </div>
                  ` : ''}

                  <!-- Solutions Section -->
                  <div id="osltSolutionsSection" style="margin-bottom: 20px;">
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">💡 Solutions</h4>
                      <div style="display:flex;align-items:center;gap:8px;color:var(--text-muted);font-size:0.85rem">
                          <div class="loading-spinner" style="width:20px;height:20px;border-width:2px;margin:0"></div>
                          Loading solutions...
                      </div>
                  </div>

                  <!-- Call Details -->
                  <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">⚡ Call Details</h4>
                  <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                      <div style="background: var(--bg-surface); padding: 12px; border-radius: 4px;">
                          <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Priority</div>
                          <div style="font-weight: 600; background: ${call.PriorityName === 'High' ? '#ef4444' : call.PriorityName === 'Medium' ? '#f59e0b' : '#10b981'}; color: white; padding: 4px 8px; border-radius: 4px; display: inline-block; font-size: 0.9rem;">
                              ${call.PriorityName}
                          </div>
                      </div>
                       <div style="background: var(--bg-surface); padding: 12px; border-radius: 4px;">
                           <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Technician</div>
                           <div style="font-weight: 600; color: var(--text-primary);">${call.technicianName || '—'}</div>
                       </div>
                      <div style="background: var(--bg-surface); padding: 12px; border-radius: 4px;">
                          <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500; margin-bottom: 4px;">Assignee ID</div>
                          <div style="font-weight: 600; color: var(--text-primary);">${call.assignee || '—'}</div>
                      </div>
                  </div>


                  <!-- 3 MAIN DATES SECTION -->
                  <h4 style="color: var(--text-primary); border-bottom: 2px solid var(--blue-500); padding-bottom: 10px; margin: 0 0 20px 0; font-size: 1.1rem; font-weight: 700;">📅 Important Dates</h4>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 25px;">
                      <div style="background: rgba(59, 130, 246, 0.15); padding: 18px; border-radius: 8px; border-left: 4px solid var(--blue-500);">
                          <div style="font-size: 0.8rem; color: var(--blue-500); font-weight: 700; margin-bottom: 8px; text-transform: uppercase;">📍 Created Date</div>
                          <div style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary);">${formatDate(call.createDate)}</div>
                          <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">When the call was logged</div>
                      </div>
                      <div style="background: rgba(52, 211, 153, 0.15); padding: 18px; border-radius: 8px; border-left: 4px solid var(--green-500);">
                          <div style="font-size: 0.8rem; color: var(--green-500); font-weight: 700; margin-bottom: 8px; text-transform: uppercase;">✅ Resolved Date</div>
                          <div style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary);">${formatDate(call.resolDate)}</div>
                          <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">When issue was fixed</div>
                      </div>
                  </div>

                 <!-- Contact Information -->
                 ${call.BPContact || call.BPPhone1 || call.BPCellular || call.BPE_Mail || call.Telephone ? `
                     <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">👤 Contact Information</h4>
                     <div style="background: var(--bg-surface); padding: 15px; border-radius: 4px; margin-bottom: 20px;">
                         ${call.BPContact ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Contact Person:</strong> <span style="color: var(--text-secondary);">${call.BPContact}</span></div>` : ''}
                         ${call.Telephone ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Telephone:</strong> <span style="color: var(--text-secondary);">${call.Telephone}</span></div>` : ''}
                         ${call.BPPhone1 ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Phone:</strong> <span style="color: var(--text-secondary);">${call.BPPhone1}</span></div>` : ''}
                         ${call.BPPhone2 ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Phone 2:</strong> <span style="color: var(--text-secondary);">${call.BPPhone2}</span></div>` : ''}
                         ${call.BPCellular ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Mobile:</strong> <span style="color: var(--text-secondary);">${call.BPCellular}</span></div>` : ''}
                         ${call.BPFax ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Fax:</strong> <span style="color: var(--text-secondary);">${call.BPFax}</span></div>` : ''}
                         ${call.BPE_Mail ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Email:</strong> <span style="color: var(--text-secondary);">${call.BPE_Mail}</span></div>` : ''}
                     </div>
                 ` : ''}

                  <!-- Address Information -->
                  ${call.Street || call.City || call.ZipCode || call.Country || call.Block ? `
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">📍 Service Location</h4>
                      <div style="background: rgba(99, 102, 241, 0.1); padding: 15px; border-radius: 4px; border-left: 4px solid var(--indigo-500); margin-bottom: 20px;">
                          ${call.Street ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Street:</strong> <span style="color: var(--text-secondary);">${call.Street}</span></div>` : ''}
                          ${call.Block ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Block:</strong> <span style="color: var(--text-secondary);">${call.Block}</span></div>` : ''}
                          ${call.City ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">City:</strong> <span style="color: var(--text-secondary);">${call.City}</span></div>` : ''}
                          ${call.ZipCode ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Postal Code:</strong> <span style="color: var(--text-secondary);">${call.ZipCode}</span></div>` : ''}
                          ${call.Country ? `<div style="margin-bottom: 8px;"><strong style="color: var(--text-primary);">Country:</strong> <span style="color: var(--text-secondary);">${call.Country}</span></div>` : ''}
                      </div>
                  ` : ''}
             </div>
         `;

          if (dom.modalTitle) dom.modalTitle.textContent = `Service Call #${call.callID}`;
          if (dom.modalBody) dom.modalBody.innerHTML = html;
          if (dom.detailModal) {
              dom.detailModal.classList.add('open');
              dom.detailModal.style.display = 'flex';
          }

          // Fetch OSLT Solutions data asynchronously
          try {
              const osltResponse = await fetch(`/api/service-calls/solutions/${call.callID}`);
              const osltData = await osltResponse.json();
              const osltSection = document.getElementById('osltSolutionsSection');

              if (osltSection && osltData.success && osltData.data && osltData.data.length > 0) {
                  let osltHtml = `
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">💡 Solutions</h4>
                      <div style="display: grid; gap: 12px;">
                  `;

                  osltData.data.forEach((solution, idx) => {
                      osltHtml += `
                          <div style="background: rgba(59, 130, 246, 0.1); padding: 15px; border-left: 4px solid var(--blue-500); border-radius: 4px; margin-bottom: 12px;">
                              <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 12px; font-size: 1rem;">📌 Solution #${idx + 1}</div>
                              ${solution.Subject ? `
                                  <div style="margin-bottom: 12px;">
                                      <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600; margin-bottom: 4px; text-transform: uppercase;">Subject</div>
                                      <div style="color: var(--text-primary); font-weight: 600;">${solution.Subject}</div>
                                  </div>
                              ` : ''}
                              ${solution.Symptom ? `
                                  <div style="margin-bottom: 12px;">
                                      <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600; margin-bottom: 4px; text-transform: uppercase;">Symptom</div>
                                      <div style="color: var(--text-secondary); white-space: pre-wrap; word-wrap: break-word; line-height: 1.5;">${solution.Symptom}</div>
                                  </div>
                              ` : ''}
                              ${solution.Cause ? `
                                  <div style="margin-bottom: 12px;">
                                      <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600; margin-bottom: 4px; text-transform: uppercase;">Root Cause</div>
                                      <div style="color: var(--text-secondary); white-space: pre-wrap; word-wrap: break-word; line-height: 1.5; background: rgba(255, 107, 107, 0.05); padding: 8px; border-left: 2px solid #ef4444; border-radius: 3px;">${solution.Cause}</div>
                                  </div>
                              ` : ''}
                              ${solution.Descriptio ? `
                                  <div>
                                      <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600; margin-bottom: 4px; text-transform: uppercase;">Resolution Steps</div>
                                      <div style="color: var(--text-secondary); white-space: pre-wrap; word-wrap: break-word; line-height: 1.5; background: var(--bg-surface); padding: 10px; border-radius: 4px;">${solution.Descriptio}</div>
                                  </div>
                              ` : ''}
                          </div>
                      `;
                  });

                  osltHtml += `</div>`;
                  osltSection.innerHTML = osltHtml;
              } else if (osltSection) {
                  osltSection.innerHTML = `
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">💡 Solutions</h4>
                      <div style="color: var(--text-muted); font-size: 0.85rem;">No solutions recorded yet.</div>
                  `;
              }
          } catch (err) {
              console.error('Error fetching OSLT solutions:', err);
              const osltSection = document.getElementById('osltSolutionsSection');
              if (osltSection) {
                  osltSection.innerHTML = `
                      <h4 style="color: var(--text-primary); border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin: 0 0 15px 0; font-size: 1rem;">💡 Solutions</h4>
                      <div style="color: var(--text-muted); font-size: 0.85rem;">Could not load solutions.</div>
                  `;
              }
          }
     };


})();
