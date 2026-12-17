window.Eventify = window.Eventify || {};

window.Eventify.OrganizerPage = (function () {
  const { Icons, UI, DB, QR, PDF, Charts } = window.Eventify;

  let activeScannerStream = null;
  let scannerTimer = null;

  function stopCamera() {
    if (scannerTimer) {
      clearInterval(scannerTimer);
      scannerTimer = null;
    }
    if (activeScannerStream) {
      activeScannerStream.getTracks().forEach((t) => t.stop());
      activeScannerStream = null;
    }
  }

  function render(container, user, state = {}) {
    stopCamera();
    let currentTab = state.tab || 'overview';
    let editingEventId = state.editEventId || null;
    let pendingCheckoutPlan = state.checkoutPlan || null;

    // Filter & studio state across re-renders
    let partSearch = '';
    let partEventFilter = 'all';
    let partStatusFilter = 'all';
    let attEventFilter = '';
    let certEventFilter = '';
    let certConfigs = {};
    let aiTab = state.aiTab || 'planner';
    let aiPlannerResult = null;
    let aiProposalResult = '';

    const navItems = [
      { id: 'overview', label: 'Overview', icon: Icons.home },
      { id: 'events', label: 'My Events', icon: Icons.calendar },
      { id: 'create', label: 'Create Event', icon: Icons.plus },
      { id: 'participants', label: 'Participants', icon: Icons.users },
      { id: 'attendance', label: 'Attendance', icon: Icons.qr },
      { id: 'certificates', label: 'Certificates', icon: Icons.award },
      { id: 'analytics', label: 'Analytics', icon: Icons.chart },
      { id: 'ai', label: 'AI Assistant', icon: Icons.sparkles, badge: 'Demo' },
      { id: 'subscription', label: 'Subscription', icon: Icons.creditCard },
      { id: 'settings', label: 'Settings', icon: Icons.settings }
    ];

    function getOrgContext() {
      const db = DB.load();
      let org = db.organizations.find((o) => o.id === user.orgId);
      if (!org) {
        org = db.organizations[0];
      }
      const orgEvents = db.events.filter((e) => e.orgId === org.id);
      const eventIds = new Set(orgEvents.map((e) => e.id));
      const orgRegs = db.registrations.filter((r) => eventIds.has(r.eventId));
      const orgCerts = db.certificates.filter((c) => eventIds.has(c.eventId));
      const plan = DB.PLANS[org.plan || 'free'];
      return { db, org, orgEvents, orgRegs, orgCerts, plan };
    }

    function switchTab(tabId, extra = {}) {
      stopCamera();
      currentTab = tabId;
      if (extra.editEventId !== undefined) editingEventId = extra.editEventId;
      if (tabId === 'create' && extra.editEventId === undefined) editingEventId = null;
      draw();
    }

    function draw() {
      const ctx = getOrgContext();
      const { db, org, orgEvents, orgRegs, plan } = ctx;
      if (plan.capabilities.customBranding && org.customAccent) {
        document.documentElement.style.setProperty('--primary', org.customAccent);
      } else {
        document.documentElement.style.setProperty('--primary', '#6C4CE3');
      }
      const activeTitle = navItems.find((n) => n.id === currentTab)?.label || 'Overview';

      container.innerHTML = `
        <div class="dash-shell">
          <div class="sidebar-overlay" id="org-sidebar-overlay"></div>
          <aside class="sidebar" id="org-sidebar">
            <div class="sidebar-header">
              <a href="#home" class="brand-logo">
                <span class="brand-mark">${Icons.logo}</span>
                <span>Eventify</span>
              </a>
              <span class="badge badge-purple">${UI.esc(plan.name)}</span>
            </div>

            <div style="padding:12px 14px;border-bottom:1px solid var(--border-light)">
              <div class="text-xs text-muted">Organisasi</div>
              <div class="font-semibold text-sm truncate">${UI.esc(org.name)}</div>
              <div class="text-xs text-muted truncate">${UI.esc(org.campus)}</div>
            </div>

            <nav class="sidebar-nav">
              <div class="sidebar-section-label">Menu Organizer</div>
              ${navItems
                .map(
                  (item) => `
                <button type="button" class="sidebar-item ${currentTab === item.id ? 'active' : ''}" data-nav-tab="${item.id}">
                  ${item.icon}
                  <span>${item.label}</span>
                  ${item.badge ? `<span class="sidebar-badge">${item.badge}</span>` : ''}
                </button>
              `
                )
                .join('')}
            </nav>

            <div class="sidebar-footer">
              <a href="#explore" class="sidebar-item mb-1">
                ${Icons.compass}
                <span>Portal Publik</span>
              </a>
              <button type="button" class="sidebar-item" id="org-logout-btn" style="color:var(--danger)">
                ${Icons.logout}
                <span>Keluar</span>
              </button>
            </div>
          </aside>

          <div class="dash-main">
            <header class="topbar">
              <div class="topbar-left">
                <button type="button" class="icon-btn mobile-menu-btn" id="org-mobile-menu" aria-label="Menu">
                  ${Icons.menu}
                </button>
                <h1 class="topbar-title">${activeTitle}</h1>
              </div>
              <div class="topbar-right">
                <button type="button" class="btn btn-primary btn-sm" id="topbar-create-btn">
                  ${Icons.plus} Buat Event
                </button>
                <div class="flex items-center gap-2">
                  <div class="avatar" style="width:34px;height:34px;font-size:0.78rem">${UI.initials(user.name)}</div>
                  <div class="hidden-xs" style="line-height:1.2">
                    <div class="text-xs font-semibold">${UI.esc(user.name)}</div>
                    <div class="text-xs text-muted">Organizer</div>
                  </div>
                </div>
              </div>
            </header>

            <main class="dash-content" id="org-tab-body"></main>
          </div>
        </div>
      `;

      // Sidebar & Topbar bindings
      const sidebar = document.getElementById('org-sidebar');
      const overlay = document.getElementById('org-sidebar-overlay');
      const closeDrawer = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      };
      document.getElementById('org-mobile-menu').addEventListener('click', () => {
        sidebar.classList.add('open');
        overlay.classList.add('open');
      });
      overlay.addEventListener('click', closeDrawer);

      container.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeDrawer();
          switchTab(btn.dataset.navTab);
        });
      });

      document.getElementById('topbar-create-btn').addEventListener('click', () => {
        switchTab('create', { editEventId: null });
      });

      document.getElementById('org-logout-btn').addEventListener('click', () => {
        stopCamera();
        DB.setSession(null);
        UI.toast('Anda telah keluar dari akun.', 'info');
        window.location.hash = '#home';
      });

      const body = document.getElementById('org-tab-body');
      if (currentTab === 'overview') renderOverview(body, ctx);
      else if (currentTab === 'events') renderMyEvents(body, ctx);
      else if (currentTab === 'create') renderCreateEvent(body, ctx);
      else if (currentTab === 'participants') renderParticipants(body, ctx);
      else if (currentTab === 'attendance') renderAttendance(body, ctx);
      else if (currentTab === 'certificates') renderCertificates(body, ctx);
      else if (currentTab === 'analytics') renderAnalytics(body, ctx);
      else if (currentTab === 'ai') renderAI(body, ctx);
      else if (currentTab === 'subscription') renderSubscription(body, ctx);
      else if (currentTab === 'settings') renderSettings(body, ctx);

      if (pendingCheckoutPlan) {
        const planToPay = pendingCheckoutPlan;
        pendingCheckoutPlan = null;
        openCheckoutModal(planToPay, ctx);
      }
    }

    // ==================== 1. OVERVIEW ====================
    function renderOverview(body, ctx) {
      const { db, org, orgEvents, orgRegs, plan } = ctx;
      const activeEvents = orgEvents.filter((e) => e.status === 'published');
      const totalCheckins = orgRegs.filter((r) => r.attendanceStatus === 'checked_in').length;
      const upcoming = activeEvents
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4);
      const activities = db.activities.filter((a) => a.orgId === org.id).slice(0, 6);

      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card">
            <div>
              <div class="kpi-label">Total Events</div>
              <div class="kpi-value tabular-nums">${orgEvents.length}</div>
              <div class="kpi-sub">Paket ${UI.esc(plan.name)}</div>
            </div>
            <div class="kpi-icon">${Icons.calendar}</div>
          </div>
          <div class="card kpi-card">
            <div>
              <div class="kpi-label">Active Events</div>
              <div class="kpi-value tabular-nums">${activeEvents.length}</div>
              <div class="kpi-sub">Kuota aktif: ${plan.maxActiveEvents > 99 ? 'Unlimited' : plan.maxActiveEvents}</div>
            </div>
            <div class="kpi-icon">${Icons.zap}</div>
          </div>
          <div class="card kpi-card">
            <div>
              <div class="kpi-label">Total Participants</div>
              <div class="kpi-value tabular-nums">${orgRegs.length}</div>
              <div class="kpi-sub">Terdaftar di semua event</div>
            </div>
            <div class="kpi-icon">${Icons.users}</div>
          </div>
          <div class="card kpi-card">
            <div>
              <div class="kpi-label">Total Check-ins</div>
              <div class="kpi-value tabular-nums" style="color:var(--success)">${totalCheckins}</div>
              <div class="kpi-sub">${orgRegs.length ? Math.round((totalCheckins / orgRegs.length) * 100) : 0}% tingkat kehadiran</div>
            </div>
            <div class="kpi-icon">${Icons.qr}</div>
          </div>
        </div>

        <div class="dash-grid-2 mb-6">
          <div class="card card-pad">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 style="font-size:1.05rem;font-weight:600">Jumlah Peserta per Event</h2>
                <p class="text-xs text-muted">Perbandingan total pendaftar (ungu tua) vs check-in (ungu muda)</p>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="ov-go-analytics">Detail Analytics</button>
            </div>
            <div id="ov-participants-chart"></div>
          </div>

          <div class="card card-pad">
            <div class="flex items-center justify-between mb-4">
              <h2 style="font-size:1.05rem;font-weight:600">Recent Activities</h2>
              <span class="badge badge-neutral">Live Log</span>
            </div>
            ${
              activities.length
                ? `
              <div class="flex-col gap-3">
                ${activities
                  .map(
                    (a) => `
                  <div class="flex items-start gap-3" style="padding-bottom:10px;border-bottom:1px solid var(--border-light)">
                    <span class="badge badge-purple" style="margin-top:2px">${UI.esc(a.type)}</span>
                    <div class="flex-1">
                      <div class="text-sm">${UI.esc(a.text)}</div>
                      <div class="text-xs text-muted">${UI.formatDateTime(a.createdAt)}</div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `<div class="empty-state" style="padding:24px">Belum ada aktivitas terbaru.</div>`
            }
          </div>
        </div>

        <div class="card card-pad">
          <div class="flex items-center justify-between mb-4">
            <h2 style="font-size:1.05rem;font-weight:600">Upcoming Events</h2>
            <button type="button" class="btn btn-ghost btn-sm" id="ov-view-events">Kelola Semua Event →</button>
          </div>
          ${
            upcoming.length
              ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nama Event</th>
                    <th>Tanggal</th>
                    <th>Lokasi</th>
                    <th>Peserta</th>
                    <th>Status</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${upcoming
                    .map((ev) => {
                      const count = orgRegs.filter((r) => r.eventId === ev.id).length;
                      return `
                      <tr>
                        <td>
                          <div class="font-semibold">${UI.esc(ev.name)}</div>
                          <div class="text-xs text-muted">${UI.esc(ev.category)}</div>
                        </td>
                        <td class="text-sm">${UI.formatDate(ev.date)}<br/><span class="text-xs text-muted">${UI.esc(ev.startTime)} WIB</span></td>
                        <td class="text-sm text-secondary">${UI.esc(ev.location)}</td>
                        <td class="tabular-nums font-medium">${count} / ${ev.quota}</td>
                        <td><span class="badge badge-success">Published</span></td>
                        <td class="text-right">
                          <a href="#event/${ev.id}" class="btn btn-outline btn-sm">Halaman Publik</a>
                        </td>
                      </tr>
                    `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : `<div class="empty-state">Belum ada event mendatang. Klik <strong>Buat Event</strong> untuk memulai.</div>`
          }
        </div>
      `;

      const chartEl = document.getElementById('ov-participants-chart');
      const chartData = orgEvents.map((ev) => {
        const regs = orgRegs.filter((r) => r.eventId === ev.id);
        const checked = regs.filter((r) => r.attendanceStatus === 'checked_in').length;
        return {
          label: ev.name,
          value: regs.length,
          secondaryValue: checked
        };
      });
      Charts.renderBarChart(chartEl, chartData, { primaryLabel: 'Terdaftar', secondaryLabel: 'Check-in' });

      document.getElementById('ov-go-analytics').addEventListener('click', () => switchTab('analytics'));
      document.getElementById('ov-view-events').addEventListener('click', () => switchTab('events'));
    }

    // ==================== 2. MY EVENTS ====================
    function renderMyEvents(body, ctx) {
      const { db, orgEvents, orgRegs } = ctx;
      let searchQ = '';
      let statusFilter = 'all';

      function drawEventsList() {
        const filtered = orgEvents.filter((ev) => {
          const matchQ = !searchQ || ev.name.toLowerCase().includes(searchQ.toLowerCase());
          const matchS = statusFilter === 'all' || ev.status === statusFilter;
          return matchQ && matchS;
        });

        body.innerHTML = `
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                ${Icons.search}
                <input type="text" class="form-control" id="me-search" placeholder="Cari event..." value="${UI.esc(searchQ)}" />
              </div>
              <select class="form-control" id="me-status" style="width:auto">
                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Semua Status</option>
                <option value="published" ${statusFilter === 'published' ? 'selected' : ''}>Published</option>
                <option value="draft" ${statusFilter === 'draft' ? 'selected' : ''}>Draft / Unpublished</option>
              </select>
            </div>
            <button type="button" class="btn btn-primary" id="me-add-btn">${Icons.plus} Create Event</button>
          </div>

          ${
            filtered.length
              ? `
            <div class="events-grid">
              ${filtered
                .map((ev) => {
                  const regs = orgRegs.filter((r) => r.eventId === ev.id);
                  const pct = Math.min(100, Math.round((regs.length / Math.max(1, ev.quota)) * 100));
                  return `
                  <div class="card event-card">
                    <div class="event-poster">
                      <img src="${UI.esc(ev.posterUrl)}" alt="${UI.esc(ev.name)}" />
                      <div class="event-poster-badges">
                        <span class="badge ${ev.status === 'published' ? 'badge-success' : 'badge-neutral'}">${ev.status === 'published' ? 'Published' : 'Draft'}</span>
                        <span class="badge badge-purple">${UI.esc(ev.category)}</span>
                      </div>
                    </div>
                    <div class="event-card-body">
                      <h3 style="font-size:1.02rem;font-weight:600;line-height:1.35">${UI.esc(ev.name)}</h3>
                      <div class="event-meta">
                        <div class="event-meta-row">${Icons.calendar} <span>${UI.formatDate(ev.date)} • ${UI.esc(ev.startTime)} WIB</span></div>
                        <div class="event-meta-row">${Icons.mapPin} <span class="truncate">${UI.esc(ev.location)}</span></div>
                        <div class="event-meta-row">${Icons.users} <span>${regs.length} / ${ev.quota} peserta • ${UI.formatIDR(ev.price)}</span></div>
                      </div>
                      <div class="progress-track mb-4">
                        <div class="progress-fill" style="width:${pct}%"></div>
                      </div>
                      <div class="flex flex-wrap gap-2 mt-auto">
                        <button type="button" class="btn btn-outline btn-sm" data-ev-detail="${ev.id}">${Icons.eye} Detail</button>
                        <button type="button" class="btn btn-outline btn-sm" data-ev-edit="${ev.id}">${Icons.edit} Edit</button>
                        <button type="button" class="btn btn-outline btn-sm" data-ev-toggle="${ev.id}">
                          ${ev.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <a href="#event/${ev.id}" class="btn btn-secondary btn-sm">${Icons.externalLink} Registrasi Publik</a>
                        <button type="button" class="btn btn-outline btn-sm" data-ev-share="${ev.id}">${Icons.share} Share</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" data-ev-del="${ev.id}">${Icons.trash}</button>
                      </div>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          `
              : `<div class="card empty-state"><div class="empty-icon">${Icons.calendar}</div><h3>Belum ada event ditemukan</h3><p class="text-sm mt-1 mb-4">Buat acara baru untuk mulai menerima pendaftaran peserta.</p><button type="button" class="btn btn-primary" id="me-empty-add">Buat Event Pertama</button></div>`
          }
        `;

        const sInput = document.getElementById('me-search');
        sInput.addEventListener('input', (e) => {
          searchQ = e.target.value;
          drawEventsList();
          const n = document.getElementById('me-search');
          if (n) {
            n.focus();
            n.setSelectionRange(n.value.length, n.value.length);
          }
        });
        document.getElementById('me-status').addEventListener('change', (e) => {
          statusFilter = e.target.value;
          drawEventsList();
        });
        document.getElementById('me-add-btn').addEventListener('click', () => switchTab('create', { editEventId: null }));
        const emptyAdd = document.getElementById('me-empty-add');
        if (emptyAdd) emptyAdd.addEventListener('click', () => switchTab('create', { editEventId: null }));

        body.querySelectorAll('[data-ev-edit]').forEach((b) =>
          b.addEventListener('click', () => switchTab('create', { editEventId: b.dataset.evEdit }))
        );

        body.querySelectorAll('[data-ev-toggle]').forEach((b) =>
          b.addEventListener('click', () => {
            const latest = DB.load();
            const target = latest.events.find((e) => e.id === b.dataset.evToggle);
            if (!target) return;
            const nextStatus = target.status === 'published' ? 'draft' : 'published';
            if (nextStatus === 'published') {
              const latestOrg = latest.organizations.find((o) => o.id === target.orgId);
              const latestPlan = DB.PLANS[(latestOrg && latestOrg.plan) || 'free'];
              const currentActive = latest.events.filter((e) => e.orgId === target.orgId && e.status === 'published').length;
              if (currentActive >= latestPlan.maxActiveEvents) {
                UI.toast(`Batas ${latestPlan.maxActiveEvents} active event untuk paket ${latestPlan.name} tercapai. Upgrade paket untuk mempublikasikan lebih banyak event.`, 'warning');
                return;
              }
            }
            target.status = nextStatus;
            DB.addActivity(latest, target.orgId, `Event "${target.name}" diubah menjadi ${target.status}`, 'event');
            DB.save(latest);
            UI.toast(`Status event diubah menjadi ${target.status === 'published' ? 'Published' : 'Draft'}.`, 'success');
            draw();
          })
        );

        body.querySelectorAll('[data-ev-share]').forEach((b) =>
          b.addEventListener('click', () => {
            const ev = orgEvents.find((e) => e.id === b.dataset.evShare);
            const shareUrl = `${window.location.origin}${window.location.pathname}#event/${ev.id}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(shareUrl).catch(() => {});
            }
            UI.openModal({
              title: 'Bagikan Link Pendaftaran Event',
              bodyHtml: `
                <p class="text-sm text-secondary mb-3">Bagikan tautan di bawah ini ke grup WhatsApp, Instagram Bio, atau media kampus:</p>
                <div class="flex gap-2 mb-4">
                  <input type="text" class="form-control" id="share-url-input" readonly value="${UI.esc(shareUrl)}" />
                  <button type="button" class="btn btn-primary" id="copy-share-url">${Icons.copy} Salin</button>
                </div>
                <div class="card card-pad" style="background:var(--bg-page)">
                  <div class="text-xs font-semibold text-muted mb-1">Template Broadcast WhatsApp:</div>
                  <p class="text-xs text-secondary" style="white-space:pre-line">Halo teman-teman! Yuk ikuti *${UI.esc(ev.name)}* pada ${UI.formatDate(ev.date)} (${UI.esc(ev.startTime)} WIB) di ${UI.esc(ev.location)}.\nDaftar online & dapatkan QR Tiket di: ${UI.esc(shareUrl)}</p>
                </div>
              `,
              onMount: () => {
                document.getElementById('copy-share-url').addEventListener('click', () => {
                  const inp = document.getElementById('share-url-input');
                  inp.select();
                  if (navigator.clipboard) navigator.clipboard.writeText(inp.value).catch(() => {});
                  UI.toast('Link pendaftaran disalin ke clipboard!', 'success');
                });
              }
            });
          })
        );

        body.querySelectorAll('[data-ev-detail]').forEach((b) =>
          b.addEventListener('click', () => {
            const ev = orgEvents.find((e) => e.id === b.dataset.evDetail);
            const regs = orgRegs.filter((r) => r.eventId === ev.id);
            const checked = regs.filter((r) => r.attendanceStatus === 'checked_in').length;
            UI.openModal({
              title: ev.name,
              size: 'lg',
              bodyHtml: `
                <div style="height:200px;border-radius:12px;overflow:hidden;margin-bottom:16px">
                  <img src="${UI.esc(ev.posterUrl)}" alt="${UI.esc(ev.name)}" style="width:100%;height:100%;object-fit:cover" />
                </div>
                <div class="flex gap-2 flex-wrap mb-3">
                  <span class="badge badge-purple">${UI.esc(ev.category)}</span>
                  <span class="badge ${ev.status === 'published' ? 'badge-success' : 'badge-neutral'}">${ev.status}</span>
                  <span class="badge badge-warning">${UI.formatIDR(ev.price)}</span>
                </div>
                <p class="text-sm text-secondary mb-4">${UI.esc(ev.description)}</p>
                <div class="form-grid-2 text-sm">
                  <div><strong>Tanggal:</strong> ${UI.formatDate(ev.date)} (${UI.esc(ev.startTime)}–${UI.esc(ev.endTime)})</div>
                  <div><strong>Batas Daftar:</strong> ${UI.formatDate(ev.deadline)}</div>
                  <div><strong>Lokasi:</strong> ${UI.esc(ev.location)}</div>
                  <div><strong>Contact Person:</strong> ${UI.esc(ev.contactName)} (${UI.esc(ev.contactPhone)})</div>
                  <div><strong>Peserta Terdaftar:</strong> ${regs.length} / ${ev.quota}</div>
                  <div><strong>Sudah Check-in:</strong> ${checked} peserta</div>
                </div>
              `,
              footerHtml: `
                <a href="#event/${ev.id}" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Buka Halaman Publik</a>
                <button type="button" class="btn btn-primary" onclick="Eventify.UI.closeModal()">Tutup</button>
              `
            });
          })
        );

        body.querySelectorAll('[data-ev-del]').forEach((b) =>
          b.addEventListener('click', () => {
            const ev = orgEvents.find((e) => e.id === b.dataset.evDel);
            UI.confirmDialog({
              title: 'Hapus Event?',
              message: `Event "${ev.name}" beserta data pendaftarannya akan dihapus permanen dari workspace ini.`,
              confirmLabel: 'Ya, Hapus Event',
              danger: true,
              onConfirm: () => {
                const latest = DB.load();
                latest.events = latest.events.filter((e) => e.id !== ev.id);
                latest.registrations = latest.registrations.filter((r) => r.eventId !== ev.id);
                latest.certificates = latest.certificates.filter((c) => c.eventId !== ev.id);
                DB.save(latest);
                UI.toast('Event berhasil dihapus.', 'success');
                draw();
              }
            });
          })
        );
      }

      drawEventsList();
    }

    // ==================== 3. CREATE / EDIT EVENT ====================
    function renderCreateEvent(body, ctx) {
      const { db, org, orgEvents, plan } = ctx;
      const editingEv = editingEventId ? orgEvents.find((e) => e.id === editingEventId) : null;
      const activeCount = orgEvents.filter((e) => e.status === 'published').length;
      const isEditingDraft = editingEv && editingEv.status !== 'published';
      const hitLimit = (!editingEv || isEditingDraft) && activeCount >= plan.maxActiveEvents;

      let posterDataUrl = editingEv ? editingEv.posterUrl : '';

      body.innerHTML = `
        <div class="card card-pad" style="max-width:860px">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-6">
            <div>
              <h2 style="font-size:1.25rem;font-weight:700">${editingEv ? 'Edit Event' : 'Buat Event Baru'}</h2>
              <p class="text-sm text-muted">Lengkapi informasi acara untuk membuka halaman pendaftaran online.</p>
            </div>
            ${editingEv ? `<button type="button" class="btn btn-outline btn-sm" id="ce-cancel-edit">← Kembali ke My Events</button>` : ''}
          </div>

          ${
            hitLimit
              ? `
            <div class="card card-pad mb-6" style="background:var(--warning-bg);border-color:#FCD34D">
              <div class="flex items-center justify-between flex-wrap gap-3">
                <div class="text-sm" style="color:#92400E">
                  <strong>Batas Paket ${UI.esc(plan.name)} Tercapai:</strong> Anda sudah memiliki ${activeCount}/${plan.maxActiveEvents} active event. Anda dapat menyimpan sebagai <strong>Draft</strong> atau upgrade paket ke Pro/Business.
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="ce-upgrade-btn">Upgrade Paket</button>
              </div>
            </div>
          `
              : ''
          }

          <form id="create-event-form">
            <div class="form-group">
              <label class="form-label">Event Name <span class="req">*</span></label>
              <input type="text" class="form-control" id="ev-name" required value="${UI.esc(editingEv ? editingEv.name : '')}" placeholder="Contoh: Seminar Nasional Teknologi Kampus 2026" />
            </div>

            <div class="form-group">
              <label class="form-label">Event Description <span class="req">*</span></label>
              <textarea class="form-control" id="ev-desc" required placeholder="Jelaskan konsep acara, pembicara, dan benefit peserta...">${UI.esc(editingEv ? editingEv.description : '')}</textarea>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Event Category <span class="req">*</span></label>
                <select class="form-control" id="ev-cat">
                  ${DB.CATEGORIES.map((c) => `<option value="${c}" ${editingEv && editingEv.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Event Location <span class="req">*</span></label>
                <input type="text" class="form-control" id="ev-loc" required value="${UI.esc(editingEv ? editingEv.location : '')}" placeholder="Auditorium Kampus / Link Zoom" />
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Event Date <span class="req">*</span></label>
                <input type="date" class="form-control" id="ev-date" required value="${UI.esc(editingEv ? editingEv.date : '2026-12-28')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Start Time <span class="req">*</span></label>
                <input type="time" class="form-control" id="ev-start" required value="${UI.esc(editingEv ? editingEv.startTime : '09:00')}" />
              </div>
              <div class="form-group">
                <label class="form-label">End Time <span class="req">*</span></label>
                <input type="time" class="form-control" id="ev-end" required value="${UI.esc(editingEv ? editingEv.endTime : '15:00')}" />
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Registration Deadline <span class="req">*</span></label>
                <input type="date" class="form-control" id="ev-deadline" required value="${UI.esc(editingEv ? editingEv.deadline : '2026-12-26')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Participant Quota <span class="req">*</span></label>
                <input type="number" class="form-control" id="ev-quota" min="1" max="${plan.maxParticipantsPerEvent}" required value="${editingEv ? editingEv.quota : Math.min(100, plan.maxParticipantsPerEvent)}" />
                <span class="form-hint">Maks paket ${plan.name}: ${plan.maxParticipantsPerEvent} peserta</span>
              </div>
              <div class="form-group">
                <label class="form-label">Ticket Price (Rp — Opsional)</label>
                <input type="number" class="form-control" id="ev-price" min="0" step="1000" value="${editingEv ? editingEv.price : 0}" placeholder="0 untuk Gratis" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Contact Person Name <span class="req">*</span></label>
                <input type="text" class="form-control" id="ev-cp-name" required value="${UI.esc(editingEv ? editingEv.contactName : user.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Person Phone / WA <span class="req">*</span></label>
                <input type="tel" class="form-control" id="ev-cp-phone" required value="${UI.esc(editingEv ? editingEv.contactPhone : user.phone)}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Event Poster (Upload Gambar atau Otomatis)</label>
              <div class="flex items-center gap-4 flex-wrap">
                <input type="file" id="ev-poster-file" accept="image/*" class="form-control" style="max-width:320px" />
                <span class="text-xs text-muted">Jika dikosongkan, Eventify akan membuat poster vektor modern otomatis.</span>
              </div>
              <div id="ev-poster-preview" class="mt-3" style="max-width:340px;border-radius:10px;overflow:hidden;border:1px solid var(--border);${posterDataUrl ? '' : 'display:none'}">
                ${posterDataUrl ? `<img src="${UI.esc(posterDataUrl)}" alt="Preview Poster" />` : ''}
              </div>
            </div>

            <div class="flex items-center gap-3 pt-4" style="border-top:1px solid var(--border-light)">
              <button type="submit" data-submit-mode="published" class="btn btn-primary" ${hitLimit ? 'disabled' : ''}>
                ${Icons.check} ${editingEv ? 'Simpan & Publish' : 'Buat & Publish Event'}
              </button>
              <button type="submit" data-submit-mode="draft" class="btn btn-outline">
                Simpan sebagai Draft
              </button>
            </div>
          </form>
        </div>
      `;

      const upgBtn = document.getElementById('ce-upgrade-btn');
      if (upgBtn) upgBtn.addEventListener('click', () => switchTab('subscription'));
      const cancelBtn = document.getElementById('ce-cancel-edit');
      if (cancelBtn) cancelBtn.addEventListener('click', () => switchTab('events'));

      document.getElementById('ev-poster-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          posterDataUrl = reader.result;
          const prev = document.getElementById('ev-poster-preview');
          prev.style.display = 'block';
          prev.innerHTML = `<img src="${posterDataUrl}" alt="Poster Preview" />`;
        };
        reader.readAsDataURL(file);
      });

      let chosenStatus = 'published';
      body.querySelectorAll('[data-submit-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          chosenStatus = btn.dataset.submitMode;
        });
      });

      document.getElementById('create-event-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('ev-name').value.trim();
        const description = document.getElementById('ev-desc').value.trim();
        const category = document.getElementById('ev-cat').value;
        const location = document.getElementById('ev-loc').value.trim();
        const date = document.getElementById('ev-date').value;
        const startTime = document.getElementById('ev-start').value;
        const endTime = document.getElementById('ev-end').value;
        const deadline = document.getElementById('ev-deadline').value;
        const quota = Number(document.getElementById('ev-quota').value);
        const price = Math.max(0, Number(document.getElementById('ev-price').value) || 0);
        const contactName = document.getElementById('ev-cp-name').value.trim();
        const contactPhone = document.getElementById('ev-cp-phone').value.trim();

        if (endTime <= startTime) {
          UI.toast('End Time harus lebih akhir dari Start Time.', 'error');
          return;
        }
        if (quota > plan.maxParticipantsPerEvent) {
          UI.toast(`Kuota melebihi batas paket ${plan.name} (${plan.maxParticipantsPerEvent} peserta).`, 'error');
          return;
        }

        const latest = DB.load();
        const finalPoster = posterDataUrl || DB.makeSvgPoster(name, `${category} • ${org.name}`, org.customAccent || '#6C4CE3');

        if (editingEv) {
          const target = latest.events.find((ev) => ev.id === editingEv.id);
          Object.assign(target, {
            name,
            description,
            category,
            location,
            date,
            startTime,
            endTime,
            deadline,
            quota,
            price,
            posterUrl: finalPoster,
            contactName,
            contactPhone,
            status: chosenStatus
          });
          DB.addActivity(latest, org.id, `Event "${name}" diperbarui`, 'event');
          UI.toast('Perubahan event berhasil disimpan!', 'success');
        } else {
          latest.events.unshift({
            id: DB.uid('evt'),
            orgId: org.id,
            name,
            description,
            category,
            location,
            date,
            startTime,
            endTime,
            deadline,
            quota,
            price,
            posterUrl: finalPoster,
            contactName,
            contactPhone,
            status: chosenStatus,
            views: 0,
            createdAt: new Date().toISOString()
          });
          DB.addActivity(latest, org.id, `Event baru "${name}" dibuat (${chosenStatus})`, 'event');
          UI.toast(`Event "${name}" berhasil dibuat!`, 'success');
        }
        DB.save(latest);
        editingEventId = null;
        switchTab('events');
      });
    }

    // ==================== 4. PARTICIPANTS ====================
    function renderParticipants(body, ctx) {
      const { orgEvents, orgRegs, plan } = ctx;

      function getFiltered() {
        return orgRegs.filter((r) => {
          const q = partSearch.trim().toLowerCase();
          const matchQ =
            !q ||
            r.fullName.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.campusFaculty.toLowerCase().includes(q) ||
            r.ticketCode.toLowerCase().includes(q);
          const matchEv = partEventFilter === 'all' || r.eventId === partEventFilter;
          const matchSt =
            partStatusFilter === 'all' ||
            (partStatusFilter === 'checked_in' && r.attendanceStatus === 'checked_in') ||
            (partStatusFilter === 'registered' && r.attendanceStatus === 'registered') ||
            (partStatusFilter === 'paid' && r.paymentStatus === 'paid') ||
            (partStatusFilter === 'pending' && r.paymentStatus === 'pending');
          return matchQ && matchEv && matchSt;
        });
      }

      function drawTable() {
        const rows = getFiltered();
        body.innerHTML = `
          <div class="card card-pad mb-4">
            <div class="toolbar" style="margin-bottom:0">
              <div class="toolbar-filters">
                <div class="search-input-wrap">
                  ${Icons.search}
                  <input type="text" class="form-control" id="part-search" placeholder="Cari nama, email, kampus, kode tiket..." value="${UI.esc(partSearch)}" />
                </div>
                <select class="form-control" id="part-event" style="width:auto;max-width:220px">
                  <option value="all">Semua Event</option>
                  ${orgEvents.map((e) => `<option value="${e.id}" ${partEventFilter === e.id ? 'selected' : ''}>${UI.esc(e.name)}</option>`).join('')}
                </select>
                <select class="form-control" id="part-status" style="width:auto">
                  <option value="all" ${partStatusFilter === 'all' ? 'selected' : ''}>Semua Status</option>
                  <option value="checked_in" ${partStatusFilter === 'checked_in' ? 'selected' : ''}>Checked In</option>
                  <option value="registered" ${partStatusFilter === 'registered' ? 'selected' : ''}>Belum Check-in</option>
                  <option value="paid" ${partStatusFilter === 'paid' ? 'selected' : ''}>Pembayaran Lunas</option>
                  <option value="pending" ${partStatusFilter === 'pending' ? 'selected' : ''}>Pending Bayar</option>
                </select>
              </div>
              <button type="button" class="btn btn-outline" id="part-export-csv">${Icons.download} Export CSV (${rows.length})</button>
            </div>
          </div>

          <div class="card">
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Peserta</th>
                    <th>Event</th>
                    <th>Universitas / Fakultas</th>
                    <th>Waktu Daftar</th>
                    <th>Pembayaran</th>
                    <th>Kehadiran</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    rows.length
                      ? rows
                          .map((r) => {
                            const ev = orgEvents.find((e) => e.id === r.eventId);
                            const payBadge =
                              r.paymentStatus === 'paid'
                                ? '<span class="badge badge-success">Paid</span>'
                                : r.paymentStatus === 'pending'
                                ? '<span class="badge badge-warning">Pending</span>'
                                : '<span class="badge badge-neutral">Free</span>';
                            const attBadge =
                              r.attendanceStatus === 'checked_in'
                                ? '<span class="badge badge-success">Checked In</span>'
                                : '<span class="badge badge-info">Registered</span>';
                            return `
                            <tr>
                              <td>
                                <div class="font-semibold">${UI.esc(r.fullName)}</div>
                                <div class="text-xs text-muted">${UI.esc(r.email)} • ${UI.esc(r.phone)}</div>
                              </td>
                              <td class="text-sm">${UI.esc(ev ? ev.name : '-')}</td>
                              <td class="text-sm text-secondary">${UI.esc(r.campusFaculty)}</td>
                              <td class="text-xs text-muted">${UI.formatDateTime(r.registeredAt)}</td>
                              <td>${payBadge}</td>
                              <td>${attBadge}</td>
                              <td class="text-right">
                                <button type="button" class="btn btn-outline btn-sm" data-part-detail="${r.id}">${Icons.eye} Detail</button>
                              </td>
                            </tr>
                          `;
                          })
                          .join('')
                      : `<tr><td colspan="7"><div class="empty-state">Tidak ada data peserta yang sesuai filter.</div></td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        `;

        const sEl = document.getElementById('part-search');
        sEl.addEventListener('input', (e) => {
          partSearch = e.target.value;
          drawTable();
          const n = document.getElementById('part-search');
          if (n) {
            n.focus();
            n.setSelectionRange(n.value.length, n.value.length);
          }
        });
        document.getElementById('part-event').addEventListener('change', (e) => {
          partEventFilter = e.target.value;
          drawTable();
        });
        document.getElementById('part-status').addEventListener('change', (e) => {
          partStatusFilter = e.target.value;
          drawTable();
        });

        document.getElementById('part-export-csv').addEventListener('click', () => {
          if (!plan.capabilities.exportCsv) {
            UI.toast('Export CSV tersedia mulai paket Pro. Silakan upgrade paket di menu Subscription.', 'warning');
            return;
          }
          const headers = ['Nama Lengkap', 'Email', 'Telepon', 'Universitas/Fakultas', 'Event', 'Kode Tiket', 'Waktu Registrasi', 'Pembayaran', 'Kehadiran', 'Waktu Check-in'];
          const csvRows = rows.map((r) => {
            const ev = orgEvents.find((e) => e.id === r.eventId);
            return [
              r.fullName,
              r.email,
              r.phone,
              r.campusFaculty,
              ev ? ev.name : '',
              r.ticketCode,
              r.registeredAt,
              r.paymentStatus,
              r.attendanceStatus,
              r.checkedInAt || ''
            ];
          });
          DB.exportCSV(`participants-eventify-${new Date().toISOString().slice(0, 10)}.csv`, headers, csvRows);
          UI.toast(`Berhasil mengekspor ${rows.length} data peserta ke CSV.`, 'success');
        });

        body.querySelectorAll('[data-part-detail]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const reg = orgRegs.find((r) => r.id === btn.dataset.partDetail);
            const ev = orgEvents.find((e) => e.id === reg.eventId);
            UI.openModal({
              title: 'Detail Peserta',
              bodyHtml: `
                <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
                  <div>
                    <h4 style="font-size:1.1rem;font-weight:700">${UI.esc(reg.fullName)}</h4>
                    <div class="text-sm text-muted">${UI.esc(reg.campusFaculty)}</div>
                  </div>
                  <span class="badge ${reg.attendanceStatus === 'checked_in' ? 'badge-success' : 'badge-info'}">
                    ${reg.attendanceStatus === 'checked_in' ? 'Checked In' : 'Registered'}
                  </span>
                </div>
                <div class="form-grid-2 text-sm mb-4" style="padding:14px;background:var(--bg-page);border-radius:10px">
                  <div><strong>Email:</strong><br/>${UI.esc(reg.email)}</div>
                  <div><strong>Telepon:</strong><br/>${UI.esc(reg.phone)}</div>
                  <div><strong>Event:</strong><br/>${UI.esc(ev ? ev.name : '-')}</div>
                  <div><strong>Kode Tiket:</strong><br/><span class="tabular-nums font-semibold">${UI.esc(reg.ticketCode)}</span></div>
                  <div><strong>Waktu Daftar:</strong><br/>${UI.formatDateTime(reg.registeredAt)}</div>
                  <div><strong>Waktu Check-in:</strong><br/>${reg.checkedInAt ? UI.formatDateTime(reg.checkedInAt) : '-'}</div>
                </div>
                <div class="text-center">
                  <div style="display:inline-flex;padding:10px;border:1px solid var(--border);border-radius:10px">
                    <canvas id="modal-part-qr"></canvas>
                  </div>
                </div>
              `,
              footerHtml: `
                ${
                  reg.paymentStatus === 'pending'
                    ? `<button type="button" class="btn btn-outline" id="modal-mark-paid">Konfirmasi Pembayaran</button>`
                    : ''
                }
                ${
                  reg.attendanceStatus !== 'checked_in'
                    ? `<button type="button" class="btn btn-primary" id="modal-manual-checkin">Tandai Checked In</button>`
                    : ''
                }
                <button type="button" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Tutup</button>
              `,
              onMount: () => {
                const c = document.getElementById('modal-part-qr');
                if (c) QR.drawToCanvas(c, reg.qrPayload || reg.ticketCode, 150);

                const paidBtn = document.getElementById('modal-mark-paid');
                if (paidBtn) {
                  paidBtn.addEventListener('click', () => {
                    const latest = DB.load();
                    const target = latest.registrations.find((x) => x.id === reg.id);
                    if (target) {
                      target.paymentStatus = 'paid';
                      DB.save(latest);
                      UI.closeModal();
                      UI.toast('Status pembayaran diperbarui menjadi Paid.', 'success');
                      draw();
                    }
                  });
                }

                const ciBtn = document.getElementById('modal-manual-checkin');
                if (ciBtn) {
                  ciBtn.addEventListener('click', () => {
                    const latest = DB.load();
                    const target = latest.registrations.find((x) => x.id === reg.id);
                    if (target) {
                      target.attendanceStatus = 'checked_in';
                      target.checkedInAt = new Date().toISOString();
                      DB.addActivity(latest, ev.orgId, `${target.fullName} check-in pada ${ev.name}`, 'checkin');
                      DB.save(latest);
                      UI.closeModal();
                      UI.toast(`${target.fullName} berhasil check-in!`, 'success');
                      draw();
                    }
                  });
                }
              }
            });
          });
        });
      }

      drawTable();
    }

    // ==================== 5. QR ATTENDANCE SCANNER ====================
    function renderAttendance(body, ctx) {
      const { orgEvents, orgRegs, plan } = ctx;
      if (!attEventFilter || !orgEvents.some((e) => e.id === attEventFilter)) {
        attEventFilter = orgEvents[0] ? orgEvents[0].id : '';
      }

      if (!plan.capabilities.qrAttendance) {
        body.innerHTML = `
          <div class="card card-pad text-center" style="max-width:600px;margin:24px auto">
            <div class="empty-icon">${Icons.qr}</div>
            <h2 style="font-size:1.25rem;font-weight:700">QR Code Attendance Tersedia di Paket Pro & Business</h2>
            <p class="text-sm text-secondary mt-2 mb-5">Upgrade organisasi Anda ke paket Pro (Rp49.000/bulan) untuk mengaktifkan pemindai QR Code check-in anti-duplikasi.</p>
            <button type="button" class="btn btn-primary" id="att-upg-btn">Lihat Paket Subscription</button>
          </div>
        `;
        document.getElementById('att-upg-btn').addEventListener('click', () => switchTab('subscription'));
        return;
      }

      const selectedEv = orgEvents.find((e) => e.id === attEventFilter);
      const evRegs = selectedEv ? orgRegs.filter((r) => r.eventId === selectedEv.id) : [];
      const checkedCount = evRegs.filter((r) => r.attendanceStatus === 'checked_in').length;
      const pendingList = evRegs.filter((r) => r.attendanceStatus !== 'checked_in');
      const checkedList = evRegs
        .filter((r) => r.attendanceStatus === 'checked_in')
        .sort((a, b) => (b.checkedInAt || '').localeCompare(a.checkedInAt || ''));

      body.innerHTML = `
        <div class="card card-pad mb-6">
          <div class="flex items-center justify-between flex-wrap gap-4">
            <div class="flex items-center gap-3 flex-wrap">
              <label class="font-semibold text-sm">Pilih Event:</label>
              <select class="form-control" id="att-event-select" style="width:auto;min-width:260px">
                ${orgEvents.map((e) => `<option value="${e.id}" ${e.id === attEventFilter ? 'selected' : ''}>${UI.esc(e.name)}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-center gap-4 text-sm">
              <span>Terdaftar: <strong class="tabular-nums">${evRegs.length}</strong></span>
              <span style="color:var(--success)">Checked In: <strong class="tabular-nums">${checkedCount}</strong></span>
              <span>Belum Hadir: <strong class="tabular-nums">${pendingList.length}</strong></span>
            </div>
          </div>
        </div>

        <div class="dash-grid-2 mb-6">
          <!-- Scanner + Manual Input -->
          <div class="card card-pad">
            <div class="flex items-center justify-between mb-3">
              <h2 style="font-size:1.05rem;font-weight:600">QR Code Scanner</h2>
              <button type="button" class="btn btn-outline btn-sm" id="att-cam-btn">${Icons.camera} Aktifkan Kamera</button>
            </div>
            <div class="scanner-box mb-4" id="att-scanner-box">
              <div class="text-center" style="padding:24px">
                <div style="width:48px;height:48px;margin:0 auto 10px;opacity:0.75">${Icons.qr}</div>
                <div class="text-sm font-medium">Kamera Belum Diaktifkan</div>
                <div class="text-xs mt-1" style="color:#94A3B8">Klik "Aktifkan Kamera" atau gunakan input kode tiket manual di bawah.</div>
              </div>
            </div>

            <form id="att-manual-form" class="flex gap-2">
              <input type="text" class="form-control" id="att-manual-code" placeholder="Input kode tiket manual (contoh: EVT101-BAGAS-902)" required />
              <button type="submit" class="btn btn-primary">Check-In</button>
            </form>
            <div id="att-scan-feedback" class="mt-3"></div>
          </div>

          <!-- Quick Demo Check-in Simulator -->
          <div class="card card-pad">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h2 style="font-size:1.05rem;font-weight:600">Simulasi Scan Peserta</h2>
                <p class="text-xs text-muted">Klik tombol "Simulasi Scan" untuk menguji validasi QR tanpa kamera eksternal.</p>
              </div>
              <span class="badge badge-purple">${pendingList.length} Menunggu</span>
            </div>
            ${
              pendingList.length
                ? `
              <div class="flex-col gap-2" style="max-height:290px;overflow-y:auto">
                ${pendingList
                  .map(
                    (r) => `
                  <div class="flex items-center justify-between gap-3" style="padding:10px 12px;border:1px solid var(--border);border-radius:10px">
                    <div class="min-w-0">
                      <div class="font-semibold text-sm truncate">${UI.esc(r.fullName)}</div>
                      <div class="text-xs text-muted tabular-nums">${UI.esc(r.ticketCode)}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-sim-scan="${UI.esc(r.ticketCode)}">${Icons.qr} Simulasi Scan</button>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `<div class="empty-state" style="padding:36px">Semua peserta terdaftar pada event ini sudah melakukan check-in!</div>`
            }
          </div>
        </div>

        <div class="card card-pad">
          <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:14px">Riwayat Check-in (${checkedList.length})</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nama Peserta</th>
                  <th>Kode Tiket</th>
                  <th>Asal Kampus / Fakultas</th>
                  <th>Waktu Check-in</th>
                  <th>Status</th>
                  <th class="text-right">Uji Duplikasi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  checkedList.length
                    ? checkedList
                        .map(
                          (r) => `
                        <tr>
                          <td class="font-semibold">${UI.esc(r.fullName)}</td>
                          <td class="tabular-nums text-xs">${UI.esc(r.ticketCode)}</td>
                          <td class="text-sm text-secondary">${UI.esc(r.campusFaculty)}</td>
                          <td class="text-xs text-muted">${UI.formatDateTime(r.checkedInAt)}</td>
                          <td><span class="badge badge-success">Checked In</span></td>
                          <td class="text-right">
                            <button type="button" class="btn btn-ghost btn-sm" data-sim-scan="${UI.esc(r.ticketCode)}">Scan Ulang</button>
                          </td>
                        </tr>
                      `
                        )
                        .join('')
                    : `<tr><td colspan="6"><div class="empty-state" style="padding:24px">Belum ada peserta yang check-in.</div></td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('att-event-select').addEventListener('change', (e) => {
        stopCamera();
        attEventFilter = e.target.value;
        draw();
      });

      function processTicketScan(rawInput) {
        let code = String(rawInput || '').trim();
        if (code.startsWith('EVENTIFY|')) {
          const parts = code.split('|');
          code = parts[1] || code;
        }
        const latest = DB.load();
        const reg = latest.registrations.find(
          (r) => r.eventId === attEventFilter && r.ticketCode.toLowerCase() === code.toLowerCase()
        );
        const fb = document.getElementById('att-scan-feedback');

        if (!reg) {
          if (fb) {
            fb.innerHTML = `<div class="badge badge-danger w-full" style="padding:10px">Kode tiket "${UI.esc(code)}" tidak ditemukan untuk event ini.</div>`;
          }
          UI.toast('Kode tiket tidak valid untuk event ini.', 'error');
          return;
        }

        if (reg.attendanceStatus === 'checked_in') {
          if (fb) {
            fb.innerHTML = `<div class="badge badge-warning w-full" style="padding:10px">Ditolak: QR Code ${UI.esc(reg.ticketCode)} sudah digunakan oleh ${UI.esc(reg.fullName)} pada ${UI.formatDateTime(reg.checkedInAt)}.</div>`;
          }
          UI.toast('QR Code sudah digunakan! Tidak bisa check-in dua kali.', 'warning');
          return;
        }

        reg.attendanceStatus = 'checked_in';
        reg.checkedInAt = new Date().toISOString();
        const ev = latest.events.find((e) => e.id === reg.eventId);
        DB.addActivity(latest, ev.orgId, `${reg.fullName} melakukan check-in QR pada ${ev.name}`, 'checkin');
        DB.save(latest);
        UI.toast(`Check-in berhasil: ${reg.fullName}!`, 'success');
        draw();
      }

      document.getElementById('att-manual-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = document.getElementById('att-manual-code').value;
        processTicketScan(val);
      });

      body.querySelectorAll('[data-sim-scan]').forEach((btn) => {
        btn.addEventListener('click', () => processTicketScan(btn.dataset.simScan));
      });

      document.getElementById('att-cam-btn').addEventListener('click', async () => {
        const box = document.getElementById('att-scanner-box');
        if (activeScannerStream) {
          stopCamera();
          draw();
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          UI.toast('Browser/perangkat tidak mendukung akses kamera. Gunakan input manual atau simulasi scan.', 'warning');
          return;
        }
        try {
          activeScannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          box.innerHTML = `<video id="att-video" autoplay playsinline muted></video><div class="scanner-frame"></div>`;
          const video = document.getElementById('att-video');
          video.srcObject = activeScannerStream;
          document.getElementById('att-cam-btn').innerHTML = `${Icons.x} Matikan Kamera`;

          if ('BarcodeDetector' in window) {
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            scannerTimer = setInterval(async () => {
              if (!video || video.readyState < 2) return;
              try {
                const codes = await detector.detect(video);
                if (codes && codes.length > 0 && codes[0].rawValue) {
                  stopCamera();
                  processTicketScan(codes[0].rawValue);
                }
              } catch {}
            }, 450);
          } else {
            UI.toast('Kamera aktif. Catatan: BarcodeDetector tidak tersedia di browser ini, gunakan input manual jika diperlukan.', 'info');
          }
        } catch (err) {
          UI.toast('Akses kamera ditolak atau kamera tidak tersedia. Gunakan input kode tiket manual.', 'warning');
        }
      });
    }

    // ==================== 6. E-CERTIFICATE GENERATOR ====================
    function renderCertificates(body, ctx) {
      const { db, org, orgEvents, orgRegs, orgCerts, plan } = ctx;

      if (!plan.capabilities.certificates) {
        body.innerHTML = `
          <div class="card card-pad text-center" style="max-width:600px;margin:24px auto">
            <div class="empty-icon">${Icons.award}</div>
            <h2 style="font-size:1.25rem;font-weight:700">E-Certificate Generator Tersedia di Paket Pro & Business</h2>
            <p class="text-sm text-secondary mt-2 mb-5">Terbitkan ratusan sertifikat PDF otomatis untuk peserta yang hadir hanya dengan sekali klik.</p>
            <button type="button" class="btn btn-primary" id="cert-upg-btn">Upgrade ke Paket Pro</button>
          </div>
        `;
        document.getElementById('cert-upg-btn').addEventListener('click', () => switchTab('subscription'));
        return;
      }

      if (!certEventFilter || !orgEvents.some((e) => e.id === certEventFilter)) {
        certEventFilter = orgEvents[0] ? orgEvents[0].id : '';
      }

      const selectedEv = orgEvents.find((e) => e.id === certEventFilter);
      const cfgKey = selectedEv ? selectedEv.id : 'default';
      if (!certConfigs[cfgKey]) {
        certConfigs[cfgKey] = {
          templateId: 'modern-purple',
          customTemplateUrl: null,
          eventName: selectedEv ? selectedEv.name : 'Campus Event 2026',
          organizerName: org.name,
          signatoryName: user.name,
          signatoryTitle: 'Ketua Pelaksana',
          nameX: 50,
          nameY: 48,
          fontSize: 46,
          textColor: '#0F172A',
          eligibility: 'checked_in'
        };
      }
      const config = certConfigs[cfgKey];

      const evCerts = selectedEv ? orgCerts.filter((c) => c.eventId === selectedEv.id) : [];

      body.innerHTML = `
        <div class="card card-pad mb-6">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div class="flex items-center gap-3 flex-wrap">
              <label class="font-semibold text-sm">Pilih Event:</label>
              <select class="form-control" id="cert-ev-select" style="width:auto;min-width:260px">
                ${orgEvents.map((e) => `<option value="${e.id}" ${e.id === certEventFilter ? 'selected' : ''}>${UI.esc(e.name)}</option>`).join('')}
              </select>
            </div>
            <span class="badge badge-purple">${evCerts.length} Sertifikat Diterbitkan</span>
          </div>
        </div>

        <div class="dash-grid-2 mb-6">
          <div class="card card-pad">
            <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:14px">Pengaturan Template & Posisi Nama</h2>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Template Bawaan</label>
                <select class="form-control" id="cert-tpl">
                  <option value="modern-purple" ${config.templateId === 'modern-purple' ? 'selected' : ''}>Modern Purple SaaS</option>
                  <option value="classic-gold" ${config.templateId === 'classic-gold' ? 'selected' : ''}>Classic Academic Gold</option>
                  <option value="minimal-slate" ${config.templateId === 'minimal-slate' ? 'selected' : ''}>Minimalist Slate</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Upload Template Kustom (Opsional)</label>
                <input type="file" id="cert-custom-file" accept="image/*" class="form-control" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Nama Acara di Sertifikat</label>
              <input type="text" class="form-control" id="cert-ev-name" value="${UI.esc(config.eventName)}" />
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Nama Penyelenggara</label>
                <input type="text" class="form-control" id="cert-org-name" value="${UI.esc(config.organizerName)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Penandatangan & Jabatan</label>
                <div class="flex gap-2">
                  <input type="text" class="form-control" id="cert-sig-name" value="${UI.esc(config.signatoryName)}" placeholder="Nama" />
                  <input type="text" class="form-control" id="cert-sig-title" value="${UI.esc(config.signatoryTitle)}" placeholder="Jabatan" />
                </div>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Posisi Horizontal Nama (<span id="val-x">${config.nameX}</span>%)</label>
                <input type="range" id="cert-x" min="20" max="80" value="${config.nameX}" />
              </div>
              <div class="form-group">
                <label class="form-label">Posisi Vertikal Nama (<span id="val-y">${config.nameY}</span>%)</label>
                <input type="range" id="cert-y" min="25" max="75" value="${config.nameY}" />
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Ukuran Font (<span id="val-fs">${config.fontSize}</span>px)</label>
                <input type="range" id="cert-fs" min="28" max="64" value="${config.fontSize}" />
              </div>
              <div class="form-group">
                <label class="form-label">Warna Nama</label>
                <input type="color" id="cert-color" value="${UI.esc(config.textColor)}" class="form-control" style="height:40px;padding:4px" />
              </div>
              <div class="form-group">
                <label class="form-label">Ketentuan Penerima</label>
                <select class="form-control" id="cert-elig">
                  <option value="checked_in" ${config.eligibility === 'checked_in' ? 'selected' : ''}>Hanya yang Checked In</option>
                  <option value="all" ${config.eligibility === 'all' ? 'selected' : ''}>Semua Terdaftar</option>
                </select>
              </div>
            </div>

            <div class="flex gap-2 flex-wrap mt-2">
              <button type="button" class="btn btn-primary" id="cert-generate-btn">${Icons.award} Generate Sertifikat Otomatis</button>
              <button type="button" class="btn btn-outline" id="cert-preview-pdf">${Icons.download} Download Sample PDF</button>
            </div>
          </div>

          <div class="card card-pad">
            <div class="flex items-center justify-between mb-3">
              <h2 style="font-size:1.05rem;font-weight:600">Live Preview Sertifikat</h2>
              <span class="text-xs text-muted">Contoh Nama: Nadia Putri</span>
            </div>
            <div class="cert-preview-wrap">
              <canvas id="cert-studio-canvas"></canvas>
            </div>
          </div>
        </div>

        <div class="card card-pad">
          <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:14px">Daftar Sertifikat Diterbitkan (${evCerts.length})</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nomor Sertifikat</th>
                  <th>Nama Peserta</th>
                  <th>Acara</th>
                  <th>Tanggal Terbit</th>
                  <th class="text-right">Download</th>
                </tr>
              </thead>
              <tbody>
                ${
                  evCerts.length
                    ? evCerts
                        .map(
                          (c) => `
                        <tr>
                          <td class="tabular-nums font-medium text-xs">${UI.esc(c.certNumber)}</td>
                          <td class="font-semibold">${UI.esc(c.recipientName)}</td>
                          <td class="text-sm text-secondary">${UI.esc(c.eventName)}</td>
                          <td class="text-xs text-muted">${UI.formatDateTime(c.issuedAt)}</td>
                          <td class="text-right">
                            <div class="flex gap-2 justify-end">
                              <button type="button" class="btn btn-outline btn-sm" data-prev-cert="${c.id}">${Icons.eye} Preview</button>
                              <button type="button" class="btn btn-outline btn-sm" data-dl-cert="${c.id}">${Icons.download} PDF</button>
                            </div>
                          </td>
                        </tr>
                      `
                        )
                        .join('')
                    : `<tr><td colspan="5"><div class="empty-state" style="padding:24px">Belum ada sertifikat diterbitkan untuk event ini. Klik <strong>Generate Sertifikat Otomatis</strong> di atas.</div></td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      const canvas = document.getElementById('cert-studio-canvas');
      function updatePreview() {
        UI.drawCertificateCanvas(canvas, {
          ...config,
          recipientName: 'Nadia Putri',
          certNumber: 'EC/PREVIEW/2026/001',
          issuedDate: UI.formatDate(new Date().toISOString())
        });
      }
      updatePreview();

      document.getElementById('cert-ev-select').addEventListener('change', (e) => {
        certEventFilter = e.target.value;
        draw();
      });

      document.getElementById('cert-tpl').addEventListener('change', (e) => {
        config.templateId = e.target.value;
        config.customTemplateUrl = null;
        updatePreview();
      });

      document.getElementById('cert-custom-file').addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = 1200;
            c.height = 850;
            const ctx2d = c.getContext('2d');
            ctx2d.fillStyle = '#FFFFFF';
            ctx2d.fillRect(0, 0, c.width, c.height);
            ctx2d.drawImage(img, 0, 0, c.width, c.height);
            config.customTemplateUrl = c.toDataURL('image/jpeg', 0.82);
            updatePreview();
            UI.toast('Template sertifikat kustom dimuat.', 'success');
          };
          img.src = r.result;
        };
        r.readAsDataURL(f);
      });

      const bindField = (id, key, labelId) => {
        document.getElementById(id).addEventListener('input', (e) => {
          config[key] = e.target.value;
          if (labelId) document.getElementById(labelId).textContent = e.target.value;
          updatePreview();
        });
      };
      bindField('cert-ev-name', 'eventName');
      bindField('cert-org-name', 'organizerName');
      bindField('cert-sig-name', 'signatoryName');
      bindField('cert-sig-title', 'signatoryTitle');
      bindField('cert-x', 'nameX', 'val-x');
      bindField('cert-y', 'nameY', 'val-y');
      bindField('cert-fs', 'fontSize', 'val-fs');
      bindField('cert-color', 'textColor');

      document.getElementById('cert-elig').addEventListener('change', (e) => {
        config.eligibility = e.target.value;
      });

      document.getElementById('cert-preview-pdf').addEventListener('click', () => {
        PDF.downloadCanvasAsPDF(canvas, 'Sample-Certificate-Eventify.pdf');
        UI.toast('Sample sertifikat PDF diunduh.', 'success');
      });

      document.getElementById('cert-generate-btn').addEventListener('click', () => {
        if (!selectedEv) return;
        const latest = DB.load();
        const eligibleRegs = latest.registrations.filter(
          (r) =>
            r.eventId === selectedEv.id &&
            (config.eligibility === 'all' || r.attendanceStatus === 'checked_in')
        );
        if (!eligibleRegs.length) {
          UI.toast('Tidak ada peserta yang memenuhi ketentuan (belum ada yang Check-in).', 'warning');
          return;
        }
        let created = 0;
        eligibleRegs.forEach((reg, idx) => {
          const existing = latest.certificates.find((c) => c.registrationId === reg.id);
          if (!existing) {
            latest.certificates.push({
              id: DB.uid('cert'),
              eventId: selectedEv.id,
              registrationId: reg.id,
              certNumber: `EC/${selectedEv.id.toUpperCase().replace('-', '')}/${String(latest.certificates.length + 1).padStart(3, '0')}`,
              recipientName: reg.fullName,
              eventName: config.eventName,
              organizerName: config.organizerName,
              templateId: config.templateId,
              customTemplateUrl: config.customTemplateUrl,
              signatoryName: config.signatoryName,
              signatoryTitle: config.signatoryTitle,
              nameX: Number(config.nameX),
              nameY: Number(config.nameY),
              fontSize: Number(config.fontSize),
              textColor: config.textColor,
              issuedAt: new Date().toISOString()
            });
            created++;
          } else {
            Object.assign(existing, {
              eventName: config.eventName,
              organizerName: config.organizerName,
              templateId: config.templateId,
              customTemplateUrl: config.customTemplateUrl,
              signatoryName: config.signatoryName,
              signatoryTitle: config.signatoryTitle,
              nameX: Number(config.nameX),
              nameY: Number(config.nameY),
              fontSize: Number(config.fontSize),
              textColor: config.textColor
            });
          }
        });
        DB.addActivity(latest, org.id, `Menerbitkan ${created} sertifikat baru untuk ${selectedEv.name}`, 'certificate');
        DB.save(latest);
        UI.toast(`${created} sertifikat baru diterbitkan & siap diakses peserta!`, 'success');
        draw();
      });

      body.querySelectorAll('[data-prev-cert]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cert = evCerts.find((c) => c.id === btn.dataset.prevCert);
          if (!cert) return;
          UI.openModal({
            title: `Preview Sertifikat — ${cert.recipientName}`,
            size: 'lg',
            bodyHtml: `<div class="cert-preview-wrap"><canvas id="org-cert-modal-canvas"></canvas></div>`,
            footerHtml: `
              <button type="button" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Tutup</button>
              <button type="button" class="btn btn-primary" id="org-cert-modal-dl">${Icons.download} Download PDF</button>
            `,
            onMount: () => {
              const mc = document.getElementById('org-cert-modal-canvas');
              UI.drawCertificateCanvas(mc, { ...cert, issuedDate: UI.formatDate(cert.issuedAt) });
              document.getElementById('org-cert-modal-dl').addEventListener('click', () => {
                PDF.downloadCanvasAsPDF(mc, `Certificate-${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
                UI.toast(`Sertifikat PDF untuk ${cert.recipientName} diunduh.`, 'success');
              });
            }
          });
        });
      });

      body.querySelectorAll('[data-dl-cert]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cert = evCerts.find((c) => c.id === btn.dataset.dlCert);
          if (!cert) return;
          const offCanvas = document.createElement('canvas');
          UI.drawCertificateCanvas(
            offCanvas,
            {
              ...cert,
              issuedDate: UI.formatDate(cert.issuedAt)
            },
            () => {
              PDF.downloadCanvasAsPDF(offCanvas, `Certificate-${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
              UI.toast(`Sertifikat PDF untuk ${cert.recipientName} diunduh.`, 'success');
            }
          );
        });
      });
    }

    // ==================== 7. ANALYTICS ====================
    function renderAnalytics(body, ctx) {
      const { orgEvents, orgRegs, plan } = ctx;
      if (!plan.capabilities.analytics) {
        body.innerHTML = `
          <div class="card card-pad text-center" style="max-width:600px;margin:24px auto">
            <div class="empty-icon">${Icons.chart}</div>
            <h2 style="font-size:1.25rem;font-weight:700">Event Analytics Tersedia di Paket Pro & Business</h2>
            <p class="text-sm text-secondary mt-2 mb-5">Dapatkan insight funnel pendaftaran, tingkat check-in, dan demografi fakultas peserta.</p>
            <button type="button" class="btn btn-primary" id="ana-upg-btn">Upgrade Paket Sekarang</button>
          </div>
        `;
        document.getElementById('ana-upg-btn').addEventListener('click', () => switchTab('subscription'));
        return;
      }

      const totalViews = orgEvents.reduce((s, e) => s + (e.views || 0), 0);
      const totalReg = orgRegs.length;
      const totalChecked = orgRegs.filter((r) => r.attendanceStatus === 'checked_in').length;
      const convRate = totalViews ? Math.round((totalReg / totalViews) * 100) : 0;
      const attRate = totalReg ? Math.round((totalChecked / totalReg) * 100) : 0;

      // Category breakdown
      const catCounts = {};
      orgEvents.forEach((ev) => {
        const count = orgRegs.filter((r) => r.eventId === ev.id).length;
        catCounts[ev.category] = (catCounts[ev.category] || 0) + count;
      });
      const palette = ['#6C4CE3', '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899'];
      const donutSlices = Object.entries(catCounts).map(([label, value], i) => ({
        label,
        value,
        color: palette[i % palette.length]
      }));

      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card">
            <div><div class="kpi-label">Total Page Views</div><div class="kpi-value tabular-nums">${totalViews.toLocaleString('id-ID')}</div></div>
            <div class="kpi-icon">${Icons.eye}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Conversion Rate</div><div class="kpi-value tabular-nums">${convRate}%</div><div class="kpi-sub">Views → Pendaftar</div></div>
            <div class="kpi-icon">${Icons.zap}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Attendance Rate</div><div class="kpi-value tabular-nums" style="color:var(--success)">${attRate}%</div><div class="kpi-sub">${totalChecked} dari ${totalReg} peserta</div></div>
            <div class="kpi-icon">${Icons.checkCircle}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Rata-rata Peserta / Event</div><div class="kpi-value tabular-nums">${orgEvents.length ? Math.round(totalReg / orgEvents.length) : 0}</div></div>
            <div class="kpi-icon">${Icons.users}</div>
          </div>
        </div>

        <div class="dash-grid-2 mb-6">
          <div class="card card-pad">
            <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:4px">Performa Pendaftar vs Check-in per Event</h2>
            <p class="text-xs text-muted mb-4">Perbandingan keterisian peserta setiap kegiatan</p>
            <div id="ana-bar-chart"></div>
          </div>
          <div class="card card-pad">
            <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:16px">Distribusi Peserta per Kategori</h2>
            <div id="ana-donut-chart"></div>
          </div>
        </div>

        <div class="card card-pad">
          <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:14px">Ringkasan Performa Event</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nama Event</th>
                  <th>Views</th>
                  <th>Pendaftar</th>
                  <th>Kuota</th>
                  <th>Check-in</th>
                  <th>Tingkat Kehadiran</th>
                </tr>
              </thead>
              <tbody>
                ${orgEvents
                  .map((ev) => {
                    const regs = orgRegs.filter((r) => r.eventId === ev.id);
                    const ch = regs.filter((r) => r.attendanceStatus === 'checked_in').length;
                    const rate = regs.length ? Math.round((ch / regs.length) * 100) : 0;
                    return `
                    <tr>
                      <td class="font-semibold">${UI.esc(ev.name)}</td>
                      <td class="tabular-nums">${ev.views || 0}</td>
                      <td class="tabular-nums">${regs.length}</td>
                      <td class="tabular-nums">${ev.quota}</td>
                      <td class="tabular-nums">${ch}</td>
                      <td>
                        <div class="flex items-center gap-2">
                          <div class="progress-track" style="width:90px"><div class="progress-fill" style="width:${rate}%"></div></div>
                          <span class="text-xs font-semibold tabular-nums">${rate}%</span>
                        </div>
                      </td>
                    </tr>
                  `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      Charts.renderBarChart(
        document.getElementById('ana-bar-chart'),
        orgEvents.map((ev) => {
          const regs = orgRegs.filter((r) => r.eventId === ev.id);
          return {
            label: ev.name,
            value: regs.length,
            secondaryValue: regs.filter((r) => r.attendanceStatus === 'checked_in').length
          };
        }),
        { primaryLabel: 'Pendaftar', secondaryLabel: 'Check-in' }
      );
      Charts.renderDonutChart(document.getElementById('ana-donut-chart'), donutSlices);
    }

    // ==================== 8. AI ASSISTANT (SIMULASI DEMO) ====================
    function renderAI(body, ctx) {
      const { org } = ctx;

      function drawAI() {
        body.innerHTML = `
          <div class="flex items-center justify-between flex-wrap gap-3 mb-5">
            <div class="tabs">
              <button type="button" class="tab-btn ${aiTab === 'planner' ? 'active' : ''}" data-ai-tab="planner">AI Event Planner</button>
              <button type="button" class="tab-btn ${aiTab === 'proposal' ? 'active' : ''}" data-ai-tab="proposal">AI Proposal Assistant</button>
            </div>
            <span class="badge badge-warning">Simulasi AI — Demo Content Mode</span>
          </div>

          ${
            aiTab === 'planner'
              ? `
            <div class="dash-grid-2">
              <div class="card card-pad">
                <h2 style="font-size:1.08rem;font-weight:600;margin-bottom:6px">AI Event Planner</h2>
                <p class="text-xs text-muted mb-4">Masukkan detail acara untuk mendapatkan simulasi checklist persiapan, timeline, dan struktur panitia.</p>
                <form id="ai-planner-form">
                  <div class="form-group">
                    <label class="form-label">Jenis Kegiatan <span class="req">*</span></label>
                    <select class="form-control" id="ai-p-type">
                      <option value="Seminar Nasional">Seminar Nasional</option>
                      <option value="Workshop & Bootcamp">Workshop & Bootcamp</option>
                      <option value="Kompetisi / Hackathon">Kompetisi / Hackathon</option>
                      <option value="Festival & Konser Kampus">Festival & Konser Kampus</option>
                    </select>
                  </div>
                  <div class="form-grid-2">
                    <div class="form-group">
                      <label class="form-label">Tanggal Acara <span class="req">*</span></label>
                      <input type="date" class="form-control" id="ai-p-date" value="2027-01-20" required />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Estimasi Jumlah Peserta</label>
                      <input type="number" class="form-control" id="ai-p-count" value="200" min="10" required />
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Konsep & Tema Acara <span class="req">*</span></label>
                    <textarea class="form-control" id="ai-p-concept" required placeholder="Contoh: Seminar karier teknologi & AI untuk mahasiswa teknik dengan 2 pembicara industri dan sesi networking.">Seminar karier teknologi & AI untuk mahasiswa lintas jurusan dengan sesi talkshow interaktif dan booth mitra karier.</textarea>
                  </div>
                  <button type="submit" class="btn btn-primary w-full">${Icons.sparkles} Generate Rencana Acara (Simulasi)</button>
                </form>
              </div>

              <div class="card card-pad" id="ai-planner-output">
                ${
                  aiPlannerResult
                    ? aiPlannerResult
                    : `
                  <div class="empty-state" style="padding:48px 16px">
                    <div class="empty-icon">${Icons.sparkles}</div>
                    <h3>Siap Membantu Merancang Acara</h3>
                    <p class="text-sm mt-1">Isi formulir di samping lalu klik <strong>Generate Rencana Acara</strong> untuk melihat checklist persiapan, timeline, dan kebutuhan divisi panitia.</p>
                  </div>
                `
                }
              </div>
            </div>
          `
              : `
            <div class="dash-grid-2">
              <div class="card card-pad">
                <h2 style="font-size:1.08rem;font-weight:600;margin-bottom:6px">AI Proposal Assistant</h2>
                <p class="text-xs text-muted mb-4">Buat draf proposal kegiatan & sponsorship yang dapat langsung Anda edit dan ekspor.</p>
                <form id="ai-prop-form">
                  <div class="form-group">
                    <label class="form-label">Nama Kegiatan <span class="req">*</span></label>
                    <input type="text" class="form-control" id="ai-pr-name" required value="Campus Innovation Summit 2027" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Tujuan Kegiatan <span class="req">*</span></label>
                    <textarea class="form-control" id="ai-pr-goal" required>Membekali mahasiswa keterampilan teknologi terapan, kolaborasi lintas disiplin, dan jembatan karier bersama praktisi industri.</textarea>
                  </div>
                  <div class="form-grid-2">
                    <div class="form-group">
                      <label class="form-label">Target Peserta</label>
                      <input type="text" class="form-control" id="ai-pr-target" value="300 Mahasiswa Se-Indonesia" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Calon Sponsor / Mitra</label>
                      <input type="text" class="form-control" id="ai-pr-sponsor" value="Perusahaan Teknologi, Bank Digital, EdTech" />
                    </div>
                  </div>
                  <button type="submit" class="btn btn-primary w-full">${Icons.fileText} Generate Draft Proposal (Simulasi)</button>
                </form>
              </div>

              <div class="card card-pad">
                <div class="flex items-center justify-between mb-3">
                  <h2 style="font-size:1.05rem;font-weight:600">Editor Draft Proposal</h2>
                  <div class="flex gap-2">
                    <button type="button" class="btn btn-outline btn-sm" id="ai-prop-copy">${Icons.copy} Salin</button>
                    <button type="button" class="btn btn-primary btn-sm" id="ai-prop-dl">${Icons.download} Unduh .TXT</button>
                  </div>
                </div>
                <textarea id="ai-prop-editor" class="form-control" style="min-height:360px;font-size:0.85rem;line-height:1.65" placeholder="Hasil simulasi draft proposal akan muncul di sini dan dapat langsung Anda edit...">${UI.esc(aiProposalResult)}</textarea>
              </div>
            </div>
          `
          }
        `;

        body.querySelectorAll('[data-ai-tab]').forEach((b) => {
          b.addEventListener('click', () => {
            aiTab = b.dataset.aiTab;
            drawAI();
          });
        });

        const pForm = document.getElementById('ai-planner-form');
        if (pForm) {
          pForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const type = document.getElementById('ai-p-type').value;
            const date = document.getElementById('ai-p-date').value;
            const count = Number(document.getElementById('ai-p-count').value) || 100;
            const concept = document.getElementById('ai-p-concept').value.trim();
            const panitiaTotal = Math.max(8, Math.round(count / 15));

            aiPlannerResult = `
              <div class="flex items-center justify-between mb-3">
                <div>
                  <span class="badge badge-purple mb-1">Hasil Simulasi AI</span>
                  <h3 style="font-size:1.08rem;font-weight:700">${UI.esc(type)} (${count} Peserta)</h3>
                  <div class="text-xs text-muted">Target tanggal: ${UI.formatDate(date)} • ${UI.esc(concept.slice(0, 70))}</div>
                </div>
              </div>

              <div class="mb-4">
                <div class="font-semibold text-sm mb-2">1. Checklist Persiapan Acara</div>
                <div class="flex-col gap-2 text-sm">
                  <label class="flex items-center gap-2"><input type="checkbox" checked /> Pembentukan panitia inti & pengajuan izin gedung kampus (H-30)</label>
                  <label class="flex items-center gap-2"><input type="checkbox" /> Finalisasi pembicara, MoU sponsor, & pembuatan halaman event di Eventify (H-21)</label>
                  <label class="flex items-center gap-2"><input type="checkbox" /> Publikasi poster & pembukaan registrasi online (H-14)</label>
                  <label class="flex items-center gap-2"><input type="checkbox" /> Technical meeting divisi & uji coba scanner QR Eventify (H-3)</label>
                  <label class="flex items-center gap-2"><input type="checkbox" /> Registrasi ulang QR, pelaksanaan, & generate E-Certificate PDF (Hari-H)</label>
                </div>
              </div>

              <div class="mb-4">
                <div class="font-semibold text-sm mb-2">2. Rekomendasi Timeline & Rundown Hari-H</div>
                <div class="text-xs text-secondary" style="background:var(--bg-page);padding:12px;border-radius:10px;line-height:1.7">
                  • <strong>08:00 – 09:00:</strong> Open Gate & QR Code Check-in Peserta<br/>
                  • <strong>09:00 – 09:30:</strong> Pembukaan, Sambutan Ketua Pelaksana & Perwakilan Kampus<br/>
                  • <strong>09:30 – 11:30:</strong> Sesi Utama (${UI.esc(type)}) & Tanya Jawab<br/>
                  • <strong>11:30 – 12:30:</strong> Networking / Ishoma & Kunjungan Booth Mitra<br/>
                  • <strong>12:30 – 13:00:</strong> Penutupan, Dokumentasi & Distribusi E-Certificate Otomatis
                </div>
              </div>

              <div>
                <div class="font-semibold text-sm mb-2">3. Kebutuhan Panitia (Estimasi ${panitiaTotal} Personel)</div>
                <div class="form-grid-2 text-xs">
                  <div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"><strong>Acara & MC:</strong> ${Math.max(2, Math.round(panitiaTotal * 0.25))} orang</div>
                  <div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"><strong>Registrasi & QR Gate:</strong> ${Math.max(2, Math.round(panitiaTotal * 0.2))} orang</div>
                  <div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"><strong>Humas & Sponsor:</strong> ${Math.max(2, Math.round(panitiaTotal * 0.25))} orang</div>
                  <div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"><strong>PDD & Perlengkapan:</strong> ${Math.max(2, Math.round(panitiaTotal * 0.3))} orang</div>
                </div>
              </div>
            `;
            UI.toast('Simulasi rencana acara berhasil dibuat!', 'success');
            drawAI();
          });
        }

        const prForm = document.getElementById('ai-prop-form');
        if (prForm) {
          prForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('ai-pr-name').value.trim();
            const goal = document.getElementById('ai-pr-goal').value.trim();
            const target = document.getElementById('ai-pr-target').value.trim();
            const sponsor = document.getElementById('ai-pr-sponsor').value.trim();

            aiProposalResult = `PROPOSAL KEGIATAN & PENAWARAN SPONSORSHIP (DRAFT SIMULASI)\n==========================================================\nJudul Kegiatan : ${name}\nPenyelenggara  : ${org.name} (${org.campus})\n\n1. LATAR BELAKANG\nPerkembangan ekosistem digital menuntut mahasiswa memiliki kompetensi praktis di luar ruang kuliah. Melalui ${name}, ${org.name} menghadirkan wadah edukasi dan kolaborasi yang relevan dengan kebutuhan industri.\n\n2. TUJUAN KEGIATAN\n${goal}\n\n3. TARGET PESERTA\n${target}\n\n4. PENAWARAN KERJASAMA SPONSOR (${sponsor})\nKami mengundang mitra strategis untuk berkontribusi melalui paket dukungan:\n- Paket Platinum (Rp5.000.000): Logo utama di panggung & e-sertifikat, sesi company talk 15 menit, booth prioritas, dan akses rekap talent opt-in.\n- Paket Gold (Rp2.500.000): Logo pada media publikasi & backdrop, booth mitra, serta penyebutan MC selama acara.\n- Paket Silver (Rp1.000.000): Penempatan logo pada materi digital dan banner pendaftaran Eventify Campus.\n\n5. PENUTUP\nBesar harapan kami Bapak/Ibu pimpinan ${sponsor} dapat berpartisipasi mendukung kesuksesan ${name}.`;
            UI.toast('Draft proposal simulasi berhasil dibuat & siap diedit!', 'success');
            drawAI();
          });

          const propEditor = document.getElementById('ai-prop-editor');
          if (propEditor) {
            propEditor.addEventListener('input', (e) => {
              aiProposalResult = e.target.value;
            });
          }

          document.getElementById('ai-prop-copy').addEventListener('click', () => {
            const val = document.getElementById('ai-prop-editor').value;
            if (!val) return;
            if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
            UI.toast('Draft proposal disalin ke clipboard.', 'success');
          });

          document.getElementById('ai-prop-dl').addEventListener('click', () => {
            const val = document.getElementById('ai-prop-editor').value;
            if (!val) {
              UI.toast('Generate draft proposal terlebih dahulu.', 'warning');
              return;
            }
            const blob = new Blob([val], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'Draft-Proposal-Eventify.txt';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            UI.toast('Draft proposal berhasil diunduh.', 'success');
          });
        }
      }

      drawAI();
    }

    // ==================== 9. SUBSCRIPTION & PAYMENT ====================
    function openCheckoutModal(planId, ctx) {
      const targetPlan = DB.PLANS[planId];
      const { org } = ctx;
      if (!targetPlan) return;

      if (planId === 'free') {
        UI.confirmDialog({
          title: 'Downgrade ke Paket Free?',
          message: 'Organisasi Anda akan kembali ke batas paket Free (1 active event, maks 30 peserta).',
          confirmLabel: 'Konfirmasi Downgrade',
          onConfirm: () => {
            const latest = DB.load();
            const targetOrg = latest.organizations.find((o) => o.id === org.id);
            targetOrg.plan = 'free';
            targetOrg.subscriptionStatus = 'active';
            DB.save(latest);
            UI.toast('Paket organisasi diubah ke Free.', 'success');
            draw();
          }
        });
        return;
      }

      UI.openModal({
        title: `Simulasi Checkout — Paket ${targetPlan.name}`,
        bodyHtml: `
          <div class="badge badge-warning w-full justify-center mb-4" style="padding:10px">
            Simulasi Pembayaran Prototype — Tidak ada transaksi uang nyata
          </div>
          <div class="card card-pad mb-4" style="background:var(--bg-page)">
            <div class="flex items-center justify-between mb-2">
              <span class="font-semibold">Paket ${targetPlan.name} (Bulanan)</span>
              <span class="font-bold text-primary tabular-nums">${UI.formatMoney(targetPlan.price)}</span>
            </div>
            <div class="text-xs text-muted">Organisasi: ${UI.esc(org.name)}</div>
          </div>
          <div class="form-group">
            <label class="form-label">Pilih Metode Pembayaran (Simulasi)</label>
            <select class="form-control" id="chk-method">
              <option value="QRIS (Simulasi)">QRIS (Simulasi Instan)</option>
              <option value="Virtual Account BCA (Simulasi)">Virtual Account BCA (Simulasi)</option>
              <option value="Virtual Account Mandiri (Simulasi)">Virtual Account Mandiri (Simulasi)</option>
              <option value="GoPay / OVO (Simulasi)">GoPay / OVO (Simulasi)</option>
            </select>
          </div>
          <p class="text-xs text-muted">Setelah mengklik tombol bayar simulasi, status langganan akan langsung aktif dan tercatat pada Billing History.</p>
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Batal</button>
          <button type="button" class="btn btn-primary" id="chk-pay-btn">Simulasi Bayar ${UI.formatMoney(targetPlan.price)}</button>
        `,
        onMount: () => {
          document.getElementById('chk-pay-btn').addEventListener('click', () => {
            const method = document.getElementById('chk-method').value;
            const latest = DB.load();
            const targetOrg = latest.organizations.find((o) => o.id === org.id);
            targetOrg.plan = planId;
            targetOrg.subscriptionStatus = 'active';
            latest.transactions.unshift({
              id: DB.uid('trx'),
              orgId: org.id,
              userId: user.id,
              type: 'subscription',
              description: `Langganan Paket ${targetPlan.name} (Bulanan) — ${org.name}`,
              plan: planId,
              amount: targetPlan.price,
              method,
              status: 'completed',
              createdAt: new Date().toISOString()
            });
            DB.addActivity(latest, org.id, `Paket langganan diperbarui ke ${targetPlan.name} (Simulasi)`, 'payment');
            DB.save(latest);
            UI.closeModal();
            UI.toast(`Pembayaran simulasi berhasil! Organisasi sekarang menggunakan paket ${targetPlan.name}.`, 'success');
            draw();
          });
        }
      });
    }

    function renderSubscription(body, ctx) {
      const { db, org, orgEvents, plan } = ctx;
      const activeEvents = orgEvents.filter((e) => e.status === 'published').length;
      const orgTx = db.transactions.filter((t) => t.orgId === org.id && t.type === 'subscription');

      body.innerHTML = `
        <div class="card card-pad mb-6">
          <div class="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="text-sm text-muted">Current Plan:</span>
                <span class="badge badge-purple">${UI.esc(plan.name)}</span>
                <span class="badge badge-success">${UI.esc(org.subscriptionStatus)}</span>
              </div>
              <div style="font-size:1.5rem;font-weight:700" class="tabular-nums">${UI.esc(plan.priceLabel)}</div>
              <div class="text-xs text-muted mt-1">
                Active Events terpakai: <strong>${activeEvents}</strong> / ${plan.maxActiveEvents > 99 ? 'Unlimited' : plan.maxActiveEvents} • Maks peserta per event: <strong>${plan.maxParticipantsPerEvent.toLocaleString('id-ID')}</strong>
              </div>
            </div>
            <div class="text-xs text-muted" style="max-width:280px">
              Catatan: Checkout menggunakan mode simulasi prototype tanpa penagihan kartu/bank nyata.
            </div>
          </div>
        </div>

        <div class="pricing-grid mb-6">
          ${['free', 'pro', 'business']
            .map((pid) => {
              const p = DB.PLANS[pid];
              const isCurrent = org.plan === pid;
              return `
              <div class="card pricing-card ${isCurrent ? 'featured' : ''}">
                ${isCurrent ? `<span class="pricing-popular">Paket Saat Ini</span>` : ''}
                <div class="font-semibold text-primary text-sm">${p.name.toUpperCase()}</div>
                <div class="pricing-price tabular-nums">${pid === 'free' ? 'Rp0' : UI.formatMoney(p.price)}<span>/bulan</span></div>
                <ul class="pricing-features">
                  ${p.features.map((f) => `<li>${Icons.check} <span>${f}</span></li>`).join('')}
                </ul>
                <button type="button" class="btn ${isCurrent ? 'btn-outline' : 'btn-primary'} w-full" data-plan-action="${pid}" ${isCurrent ? 'disabled' : ''}>
                  ${isCurrent ? 'Aktif Sekarang' : DB.PLANS[org.plan].price < p.price ? `Upgrade ke ${p.name}` : `Downgrade ke ${p.name}`}
                </button>
              </div>
            `;
            })
            .join('')}
        </div>

        ${
          plan.capabilities.sponsorManagement
            ? `
          <div class="card card-pad mb-6">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h2 style="font-size:1.05rem;font-weight:600">Sponsor Management (Fitur Business)</h2>
                <p class="text-xs text-muted">Catat dan pantau sponsor organisasi Anda</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="add-sponsor-btn">${Icons.plus} Tambah Sponsor</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Nama Sponsor</th><th>Tier</th><th>Kontribusi</th><th>Status</th></tr></thead>
                <tbody>
                  ${
                    (org.sponsors || []).length
                      ? org.sponsors
                          .map(
                            (s) => `
                          <tr>
                            <td class="font-semibold">${UI.esc(s.name)}</td>
                            <td><span class="badge badge-purple">${UI.esc(s.tier)}</span></td>
                            <td class="tabular-nums">${UI.formatMoney(s.amount)}</td>
                            <td><span class="badge ${s.status === 'Confirmed' ? 'badge-success' : 'badge-warning'}">${UI.esc(s.status)}</span></td>
                          </tr>
                        `
                          )
                          .join('')
                      : `<tr><td colspan="4" class="text-center text-muted" style="padding:18px">Belum ada sponsor tercatat.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        `
            : ''
        }

        <div class="card card-pad">
          <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:14px">Billing History (Simulasi)</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID Invoice</th>
                  <th>Deskripsi</th>
                  <th>Metode</th>
                  <th>Nominal</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody>
                ${
                  orgTx.length
                    ? orgTx
                        .map(
                          (t) => `
                        <tr>
                          <td class="tabular-nums text-xs">${UI.esc(t.id)}</td>
                          <td class="font-medium">${UI.esc(t.description)}</td>
                          <td class="text-sm text-secondary">${UI.esc(t.method)}</td>
                          <td class="tabular-nums font-semibold">${UI.formatMoney(t.amount)}</td>
                          <td><span class="badge badge-success">${UI.esc(t.status)}</span></td>
                          <td class="text-xs text-muted">${UI.formatDateTime(t.createdAt)}</td>
                        </tr>
                      `
                        )
                        .join('')
                    : `<tr><td colspan="6"><div class="empty-state" style="padding:24px">Belum ada riwayat transaksi langganan.</div></td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      body.querySelectorAll('[data-plan-action]').forEach((btn) => {
        btn.addEventListener('click', () => openCheckoutModal(btn.dataset.planAction, ctx));
      });

      const addSpon = document.getElementById('add-sponsor-btn');
      if (addSpon) {
        addSpon.addEventListener('click', () => {
          UI.openModal({
            title: 'Tambah Sponsor Baru',
            bodyHtml: `
              <form id="sp-form">
                <div class="form-group"><label class="form-label">Nama Perusahaan / Sponsor</label><input type="text" class="form-control" id="sp-name" required /></div>
                <div class="form-grid-2">
                  <div class="form-group"><label class="form-label">Tier</label><select class="form-control" id="sp-tier"><option>Platinum</option><option>Gold</option><option>Silver</option></select></div>
                  <div class="form-group"><label class="form-label">Nilai Dukungan (Rp)</label><input type="number" class="form-control" id="sp-amt" required value="2000000" /></div>
                </div>
                <div class="form-group"><label class="form-label">Status</label><select class="form-control" id="sp-status"><option>Confirmed</option><option>Negotiation</option></select></div>
                <button type="submit" class="btn btn-primary w-full">Simpan Sponsor</button>
              </form>
            `,
            onMount: () => {
              document.getElementById('sp-form').addEventListener('submit', (e) => {
                e.preventDefault();
                const latest = DB.load();
                const targetOrg = latest.organizations.find((o) => o.id === org.id);
                targetOrg.sponsors = targetOrg.sponsors || [];
                targetOrg.sponsors.push({
                  name: document.getElementById('sp-name').value.trim(),
                  tier: document.getElementById('sp-tier').value,
                  amount: Number(document.getElementById('sp-amt').value) || 0,
                  status: document.getElementById('sp-status').value
                });
                DB.save(latest);
                UI.closeModal();
                UI.toast('Sponsor berhasil ditambahkan!', 'success');
                draw();
              });
            }
          });
        });
      }
    }

    // ==================== 10. SETTINGS ====================
    function renderSettings(body, ctx) {
      const { org, plan } = ctx;
      body.innerHTML = `
        <div class="dash-grid-2">
          <div class="card card-pad">
            <h2 style="font-size:1.1rem;font-weight:600;margin-bottom:16px">Profil Organisasi</h2>
            <form id="org-settings-form">
              <div class="form-group">
                <label class="form-label">Nama Organisasi</label>
                <input type="text" class="form-control" id="set-org-name" required value="${UI.esc(org.name)}" />
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label">Tipe Organisasi</label>
                  <select class="form-control" id="set-org-type">
                    ${['BEM', 'HIMA', 'UKM', 'Komunitas', 'Kepanitiaan'].map((t) => `<option value="${t}" ${org.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Kampus / Universitas</label>
                  <input type="text" class="form-control" id="set-org-campus" required value="${UI.esc(org.campus)}" />
                </div>
              </div>
              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label">Email Organisasi</label>
                  <input type="email" class="form-control" id="set-org-email" required value="${UI.esc(org.email)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">WhatsApp Admin</label>
                  <input type="tel" class="form-control" id="set-org-phone" required value="${UI.esc(org.phone)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Deskripsi Organisasi</label>
                <textarea class="form-control" id="set-org-bio">${UI.esc(org.bio || '')}</textarea>
              </div>
              <div class="form-group">
                <div class="flex items-center justify-between">
                  <label class="form-label">Custom Branding Accent Color</label>
                  <span class="badge ${plan.capabilities.customBranding ? 'badge-success' : 'badge-neutral'}">${plan.capabilities.customBranding ? 'Aktif (Business)' : 'Paket Business'}</span>
                </div>
                <div class="flex items-center gap-3">
                  <input type="color" id="set-org-accent" value="${UI.esc(org.customAccent || '#6C4CE3')}" class="form-control" style="width:64px;height:40px;padding:4px" ${plan.capabilities.customBranding ? '' : 'disabled'} />
                  <span class="text-xs text-muted">${plan.capabilities.customBranding ? 'Warna aksen diterapkan ke workspace & poster default organisasi.' : 'Upgrade ke Business untuk menyesuaikan warna brand organisasi.'}</span>
                </div>
              </div>
              <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
            </form>
          </div>

          <div class="flex-col gap-6">
            <div class="card card-pad">
              <div class="flex items-center justify-between mb-3">
                <div>
                  <h2 style="font-size:1.05rem;font-weight:600">Tim Panitia / Organizer Accounts</h2>
                  <p class="text-xs text-muted">${plan.capabilities.multiOrganizer ? 'Multi-organizer aktif (Paket Business)' : 'Multi-organizer penuh tersedia di paket Business'}</p>
                </div>
                <button type="button" class="btn btn-outline btn-sm" id="set-add-member">${Icons.plus} Tambah</button>
              </div>
              <div class="flex-col gap-2">
                ${(org.members || [])
                  .map(
                    (m) => `
                  <div class="flex items-center justify-between" style="padding:10px;border:1px solid var(--border);border-radius:8px">
                    <div>
                      <div class="font-semibold text-sm">${UI.esc(m.name)}</div>
                      <div class="text-xs text-muted">${UI.esc(m.email)}</div>
                    </div>
                    <span class="badge badge-neutral">${UI.esc(m.role)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="card card-pad">
              <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:12px">Ubah Password Akun</h2>
              <form id="org-pass-form" class="flex-col gap-3">
                <input type="password" class="form-control" id="set-new-pass" minlength="3" required placeholder="Password baru (minimal 3 karakter)" />
                <button type="submit" class="btn btn-outline btn-sm" style="align-self:flex-start">Perbarui Password</button>
              </form>
            </div>

            <div class="card card-pad">
              <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:8px">Reset Data Demo</h2>
              <p class="text-xs text-muted mb-4">Kembalikan seluruh data acara, peserta, sertifikat, dan transaksi ke kondisi awal demo prototype.</p>
              <button type="button" class="btn btn-danger-soft btn-sm" id="set-reset-demo">Reset Demo Database</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('org-settings-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const latest = DB.load();
        const target = latest.organizations.find((o) => o.id === org.id);
        Object.assign(target, {
          name: document.getElementById('set-org-name').value.trim(),
          type: document.getElementById('set-org-type').value,
          campus: document.getElementById('set-org-campus').value.trim(),
          email: document.getElementById('set-org-email').value.trim(),
          phone: document.getElementById('set-org-phone').value.trim(),
          bio: document.getElementById('set-org-bio').value.trim(),
          customAccent: plan.capabilities.customBranding
            ? document.getElementById('set-org-accent').value
            : target.customAccent || '#6C4CE3'
        });
        DB.save(latest);
        UI.toast('Profil organisasi berhasil disimpan!', 'success');
        draw();
      });

      document.getElementById('org-pass-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const np = document.getElementById('set-new-pass').value;
        const latest = DB.load();
        const targetUser = latest.users.find((u) => u.id === user.id);
        if (targetUser) {
          targetUser.password = np;
          DB.save(latest);
          document.getElementById('set-new-pass').value = '';
          UI.toast('Password akun berhasil diperbarui!', 'success');
        }
      });

      document.getElementById('set-add-member').addEventListener('click', () => {
        if (!plan.capabilities.multiOrganizer) {
          UI.toast('Multiple organizer accounts tersedia pada paket Business (Rp99.000/bulan).', 'warning');
          return;
        }
        UI.openModal({
          title: 'Tambah Anggota Tim Organizer',
          bodyHtml: `
            <form id="mem-form">
              <div class="form-group"><label class="form-label">Nama Lengkap</label><input type="text" class="form-control" id="mem-name" required /></div>
              <div class="form-group"><label class="form-label">Email</label><input type="email" class="form-control" id="mem-email" required /></div>
              <div class="form-group"><label class="form-label">Peran Panitia</label><input type="text" class="form-control" id="mem-role" required placeholder="Koordinator Acara" /></div>
              <button type="submit" class="btn btn-primary w-full">Tambahkan Anggota</button>
            </form>
          `,
          onMount: () => {
            document.getElementById('mem-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const latest = DB.load();
              const target = latest.organizations.find((o) => o.id === org.id);
              target.members.push({
                name: document.getElementById('mem-name').value.trim(),
                email: document.getElementById('mem-email').value.trim(),
                role: document.getElementById('mem-role').value.trim()
              });
              DB.save(latest);
              UI.closeModal();
              UI.toast('Anggota tim ditambahkan!', 'success');
              draw();
            });
          }
        });
      });

      document.getElementById('set-reset-demo').addEventListener('click', () => {
        UI.confirmDialog({
          title: 'Reset Data Demo?',
          message: 'Semua perubahan lokal akan dikembalikan ke dataset awal dan Anda akan diarahkan ke halaman login.',
          confirmLabel: 'Reset Sekarang',
          danger: true,
          onConfirm: () => {
            DB.resetDemo();
            UI.toast('Database demo berhasil direset.', 'info');
            window.location.hash = '#login';
          }
        });
      });
    }

    draw();
  }

  return { render, stopCamera };
})();
