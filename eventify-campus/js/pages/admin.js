window.Eventify = window.Eventify || {};

window.Eventify.AdminPage = (function () {
  const { Icons, UI, DB, Charts } = window.Eventify;

  function render(container, user, state = {}) {
    let currentTab = state.tab || 'overview';
    let userSearch = '';
    let userRoleFilter = 'all';
    let txTypeFilter = 'all';

    const navItems = [
      { id: 'overview', label: 'Platform Overview', icon: Icons.home },
      { id: 'users', label: 'User Management', icon: Icons.users },
      { id: 'organizations', label: 'Organizations', icon: Icons.building },
      { id: 'events', label: 'Events Monitor', icon: Icons.calendar },
      { id: 'subscriptions', label: 'Subscriptions', icon: Icons.creditCard },
      { id: 'transactions', label: 'Transaction History', icon: Icons.fileText }
    ];

    function draw() {
      const db = DB.load();
      const subRevenue = db.transactions
        .filter((t) => t.type === 'subscription' && t.status === 'completed')
        .reduce((s, t) => s + (t.amount || 0), 0);
      const activeTitle = navItems.find((n) => n.id === currentTab)?.label || 'Platform Overview';

      container.innerHTML = `
        <div class="dash-shell">
          <div class="sidebar-overlay" id="adm-sidebar-overlay"></div>
          <aside class="sidebar" id="adm-sidebar">
            <div class="sidebar-header">
              <a href="#home" class="brand-logo">
                <span class="brand-mark">${Icons.logo}</span>
                <span>Eventify</span>
              </a>
              <span class="badge badge-danger">Admin</span>
            </div>

            <div style="padding:12px 14px;border-bottom:1px solid var(--border-light)">
              <div class="font-semibold text-sm truncate">${UI.esc(user.name)}</div>
              <div class="text-xs text-muted">Platform Super Admin</div>
            </div>

            <nav class="sidebar-nav">
              <div class="sidebar-section-label">Super Admin</div>
              ${navItems
                .map(
                  (item) => `
                <button type="button" class="sidebar-item ${currentTab === item.id ? 'active' : ''}" data-adm-tab="${item.id}">
                  ${item.icon}
                  <span>${item.label}</span>
                </button>
              `
                )
                .join('')}
            </nav>

            <div class="sidebar-footer">
              <a href="#explore" class="sidebar-item mb-1">${Icons.compass}<span>Portal Publik</span></a>
              <button type="button" class="sidebar-item" id="adm-logout-btn" style="color:var(--danger)">
                ${Icons.logout}<span>Keluar</span>
              </button>
            </div>
          </aside>

          <div class="dash-main">
            <header class="topbar">
              <div class="topbar-left">
                <button type="button" class="icon-btn mobile-menu-btn" id="adm-mobile-menu" aria-label="Menu">
                  ${Icons.menu}
                </button>
                <h1 class="topbar-title">${activeTitle}</h1>
              </div>
              <div class="topbar-right">
                <span class="badge badge-purple">Total Revenue: ${UI.formatMoney(subRevenue)}</span>
              </div>
            </header>

            <main class="dash-content" id="adm-tab-body"></main>
          </div>
        </div>
      `;

      const sidebar = document.getElementById('adm-sidebar');
      const overlay = document.getElementById('adm-sidebar-overlay');
      const closeDrawer = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      };
      document.getElementById('adm-mobile-menu').addEventListener('click', () => {
        sidebar.classList.add('open');
        overlay.classList.add('open');
      });
      overlay.addEventListener('click', closeDrawer);

      container.querySelectorAll('[data-adm-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          closeDrawer();
          currentTab = b.dataset.admTab;
          draw();
        });
      });

      document.getElementById('adm-logout-btn').addEventListener('click', () => {
        DB.setSession(null);
        UI.toast('Keluar dari Super Admin.', 'info');
        window.location.hash = '#home';
      });

      const body = document.getElementById('adm-tab-body');
      if (currentTab === 'overview') renderOverview(body, db, subRevenue);
      else if (currentTab === 'users') renderUsers(body, db);
      else if (currentTab === 'organizations') renderOrganizations(body, db);
      else if (currentTab === 'events') renderEventsMonitor(body, db);
      else if (currentTab === 'subscriptions') renderSubscriptions(body, db, subRevenue);
      else if (currentTab === 'transactions') renderTransactions(body, db);
    }

    function renderOverview(body, db, subRevenue) {
      const planCounts = { free: 0, pro: 0, business: 0 };
      db.organizations.forEach((o) => {
        planCounts[o.plan || 'free'] = (planCounts[o.plan || 'free'] || 0) + 1;
      });

      body.innerHTML = `
        <div class="kpi-grid">
          <div class="card kpi-card">
            <div><div class="kpi-label">Total Users</div><div class="kpi-value tabular-nums">${db.users.length}</div><div class="kpi-sub">Organizer, Peserta & Admin</div></div>
            <div class="kpi-icon">${Icons.users}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Total Organizations</div><div class="kpi-value tabular-nums">${db.organizations.length}</div><div class="kpi-sub">BEM, HIMA, UKM terdaftar</div></div>
            <div class="kpi-icon">${Icons.building}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Total Events</div><div class="kpi-value tabular-nums">${db.events.length}</div><div class="kpi-sub">${db.registrations.length} total registrasi</div></div>
            <div class="kpi-icon">${Icons.calendar}</div>
          </div>
          <div class="card kpi-card">
            <div><div class="kpi-label">Total Subscription Revenue</div><div class="kpi-value tabular-nums" style="color:var(--primary)">${UI.formatMoney(subRevenue)}</div><div class="kpi-sub">Simulasi pendapatan SaaS</div></div>
            <div class="kpi-icon">${Icons.creditCard}</div>
          </div>
        </div>

        <div class="dash-grid-2 mb-6">
          <div class="card card-pad">
            <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:4px">Peserta per Organisasi</h2>
            <p class="text-xs text-muted mb-4">Total registrasi lintas event pada setiap organisasi</p>
            <div id="adm-org-chart"></div>
          </div>
          <div class="card card-pad">
            <h2 style="font-size:1.05rem;font-weight:600;margin-bottom:16px">Distribusi Paket Organisasi</h2>
            <div id="adm-plan-donut"></div>
          </div>
        </div>

        <div class="card card-pad">
          <div class="flex items-center justify-between mb-4">
            <h2 style="font-size:1.05rem;font-weight:600">Transaksi Terbaru</h2>
            <button type="button" class="btn btn-ghost btn-sm" id="adm-go-tx">Lihat Semua →</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Deskripsi</th><th>Tipe</th><th>Nominal</th><th>Tanggal</th></tr></thead>
              <tbody>
                ${db.transactions
                  .slice(0, 5)
                  .map(
                    (t) => `
                  <tr>
                    <td class="tabular-nums text-xs">${UI.esc(t.id)}</td>
                    <td class="font-medium">${UI.esc(t.description)}</td>
                    <td><span class="badge ${t.type === 'subscription' ? 'badge-purple' : 'badge-info'}">${UI.esc(t.type)}</span></td>
                    <td class="tabular-nums font-semibold">${UI.formatMoney(t.amount)}</td>
                    <td class="text-xs text-muted">${UI.formatDateTime(t.createdAt)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const orgBarData = db.organizations.map((org) => {
        const evIds = new Set(db.events.filter((e) => e.orgId === org.id).map((e) => e.id));
        const count = db.registrations.filter((r) => evIds.has(r.eventId)).length;
        return { label: org.name, value: count };
      });
      Charts.renderBarChart(document.getElementById('adm-org-chart'), orgBarData, { primaryLabel: 'Total Peserta' });

      Charts.renderDonutChart(document.getElementById('adm-plan-donut'), [
        { label: 'Free', value: planCounts.free, color: '#94A3B8' },
        { label: 'Pro', value: planCounts.pro, color: '#6C4CE3' },
        { label: 'Business', value: planCounts.business, color: '#10B981' }
      ]);

      document.getElementById('adm-go-tx').addEventListener('click', () => {
        currentTab = 'transactions';
        draw();
      });
    }

    function renderUsers(body, db) {
      const filtered = db.users.filter((u) => {
        const q = userSearch.trim().toLowerCase();
        const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.campus.toLowerCase().includes(q);
        const matchR = userRoleFilter === 'all' || u.role === userRoleFilter;
        return matchQ && matchR;
      });

      body.innerHTML = `
        <div class="card card-pad mb-4">
          <div class="toolbar" style="margin-bottom:0">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                ${Icons.search}
                <input type="text" class="form-control" id="adm-u-search" placeholder="Cari nama, email, kampus..." value="${UI.esc(userSearch)}" />
              </div>
              <select class="form-control" id="adm-u-role" style="width:auto">
                <option value="all" ${userRoleFilter === 'all' ? 'selected' : ''}>Semua Role</option>
                <option value="organizer" ${userRoleFilter === 'organizer' ? 'selected' : ''}>Organizer</option>
                <option value="participant" ${userRoleFilter === 'participant' ? 'selected' : ''}>Participant</option>
                <option value="admin" ${userRoleFilter === 'admin' ? 'selected' : ''}>Super Admin</option>
              </select>
            </div>
            <span class="text-sm text-muted">Menampilkan ${filtered.length} pengguna</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Role</th>
                  <th>Kampus / Fakultas</th>
                  <th>Status</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (u) => `
                  <tr>
                    <td>
                      <div class="font-semibold">${UI.esc(u.name)}</div>
                      <div class="text-xs text-muted">${UI.esc(u.email)}</div>
                    </td>
                    <td><span class="badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'organizer' ? 'badge-purple' : 'badge-info'}">${UI.esc(u.role)}</span></td>
                    <td class="text-sm text-secondary">${UI.esc(u.campus)}<br/><span class="text-xs text-muted">${UI.esc(u.faculty)}</span></td>
                    <td><span class="badge ${u.status === 'active' ? 'badge-success' : 'badge-neutral'}">${UI.esc(u.status)}</span></td>
                    <td class="text-right">
                      ${
                        u.id !== user.id
                          ? `<button type="button" class="btn btn-outline btn-sm" data-toggle-user="${u.id}">
                              ${u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>`
                          : `<span class="text-xs text-muted">Akun Anda</span>`
                      }
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const sEl = document.getElementById('adm-u-search');
      sEl.addEventListener('input', (e) => {
        userSearch = e.target.value;
        draw();
        const n = document.getElementById('adm-u-search');
        if (n) {
          n.focus();
          n.setSelectionRange(n.value.length, n.value.length);
        }
      });
      document.getElementById('adm-u-role').addEventListener('change', (e) => {
        userRoleFilter = e.target.value;
        draw();
      });
      body.querySelectorAll('[data-toggle-user]').forEach((b) => {
        b.addEventListener('click', () => {
          const latest = DB.load();
          const target = latest.users.find((x) => x.id === b.dataset.toggleUser);
          if (target) {
            target.status = target.status === 'active' ? 'suspended' : 'active';
            DB.save(latest);
            UI.toast(`Status akun ${target.name} diubah menjadi ${target.status}.`, 'success');
            draw();
          }
        });
      });
    }

    function renderOrganizations(body, db) {
      body.innerHTML = `
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Organisasi</th>
                  <th>Tipe</th>
                  <th>Kampus</th>
                  <th>Events</th>
                  <th>Paket</th>
                  <th>Verifikasi</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${db.organizations
                  .map((o) => {
                    const evCount = db.events.filter((e) => e.orgId === o.id).length;
                    return `
                    <tr>
                      <td>
                        <div class="font-semibold">${UI.esc(o.name)}</div>
                        <div class="text-xs text-muted">${UI.esc(o.email)}</div>
                      </td>
                      <td><span class="badge badge-neutral">${UI.esc(o.type)}</span></td>
                      <td class="text-sm text-secondary">${UI.esc(o.campus)}</td>
                      <td class="tabular-nums font-medium">${evCount}</td>
                      <td><span class="badge badge-purple">${UI.esc(DB.PLANS[o.plan || 'free'].name)}</span></td>
                      <td>
                        <span class="badge ${o.verified ? 'badge-success' : 'badge-warning'}">
                          ${o.verified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td class="text-right">
                        <button type="button" class="btn btn-outline btn-sm" data-verify-org="${o.id}">
                          ${o.verified ? 'Cabut Verified' : 'Verifikasi'}
                        </button>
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

      body.querySelectorAll('[data-verify-org]').forEach((b) => {
        b.addEventListener('click', () => {
          const latest = DB.load();
          const target = latest.organizations.find((o) => o.id === b.dataset.verifyOrg);
          if (target) {
            target.verified = !target.verified;
            DB.save(latest);
            UI.toast(`${target.name} sekarang ${target.verified ? 'Verified' : 'Pending'}.`, 'success');
            draw();
          }
        });
      });
    }

    function renderEventsMonitor(body, db) {
      body.innerHTML = `
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Penyelenggara</th>
                  <th>Tanggal</th>
                  <th>Peserta</th>
                  <th>Status</th>
                  <th class="text-right">Moderasi</th>
                </tr>
              </thead>
              <tbody>
                ${db.events
                  .map((ev) => {
                    const org = DB.getOrgById(db, ev.orgId);
                    const count = DB.getEventRegistrations(db, ev.id).length;
                    return `
                    <tr>
                      <td>
                        <div class="font-semibold">${UI.esc(ev.name)}</div>
                        <div class="text-xs text-muted">${UI.esc(ev.category)} • ${UI.formatIDR(ev.price)}</div>
                      </td>
                      <td class="text-sm text-secondary">${UI.esc(org ? org.name : '-')}</td>
                      <td class="text-sm">${UI.formatDate(ev.date)}</td>
                      <td class="tabular-nums">${count} / ${ev.quota}</td>
                      <td><span class="badge ${ev.status === 'published' ? 'badge-success' : 'badge-neutral'}">${UI.esc(ev.status)}</span></td>
                      <td class="text-right">
                        <div class="flex gap-2 justify-end">
                          <a href="#event/${ev.id}" class="btn btn-outline btn-sm">${Icons.eye}</a>
                          <button type="button" class="btn btn-outline btn-sm" data-adm-ev-toggle="${ev.id}">
                            ${ev.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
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

      body.querySelectorAll('[data-adm-ev-toggle]').forEach((b) => {
        b.addEventListener('click', () => {
          const latest = DB.load();
          const target = latest.events.find((e) => e.id === b.dataset.admEvToggle);
          if (target) {
            target.status = target.status === 'published' ? 'draft' : 'published';
            DB.save(latest);
            UI.toast(`Event "${target.name}" diubah menjadi ${target.status}.`, 'success');
            draw();
          }
        });
      });
    }

    function renderSubscriptions(body, db, subRevenue) {
      body.innerHTML = `
        <div class="card card-pad mb-6">
          <div class="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div class="text-sm text-muted">Total Subscription Revenue (Simulasi)</div>
              <div style="font-size:1.75rem;font-weight:700" class="tabular-nums text-primary">${UI.formatMoney(subRevenue)}</div>
            </div>
            <span class="badge badge-neutral">${db.organizations.length} Organisasi Aktif</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Organisasi</th>
                  <th>Kampus</th>
                  <th>Paket Saat Ini</th>
                  <th>Status</th>
                  <th class="text-right">Ubah Paket (Override Admin)</th>
                </tr>
              </thead>
              <tbody>
                ${db.organizations
                  .map(
                    (o) => `
                  <tr>
                    <td class="font-semibold">${UI.esc(o.name)}</td>
                    <td class="text-sm text-secondary">${UI.esc(o.campus)}</td>
                    <td><span class="badge badge-purple">${UI.esc(DB.PLANS[o.plan || 'free'].name)}</span></td>
                    <td><span class="badge badge-success">${UI.esc(o.subscriptionStatus)}</span></td>
                    <td class="text-right">
                      <select class="form-control" data-adm-plan="${o.id}" style="width:auto;display:inline-block;padding:6px 10px;font-size:0.82rem">
                        <option value="free" ${o.plan === 'free' ? 'selected' : ''}>Free</option>
                        <option value="pro" ${o.plan === 'pro' ? 'selected' : ''}>Pro (Rp49rb)</option>
                        <option value="business" ${o.plan === 'business' ? 'selected' : ''}>Business (Rp99rb)</option>
                      </select>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      body.querySelectorAll('[data-adm-plan]').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          const latest = DB.load();
          const target = latest.organizations.find((o) => o.id === sel.dataset.admPlan);
          if (target) {
            target.plan = e.target.value;
            DB.save(latest);
            UI.toast(`Paket ${target.name} diubah ke ${DB.PLANS[target.plan].name}.`, 'success');
            draw();
          }
        });
      });
    }

    function renderTransactions(body, db) {
      const filtered = db.transactions.filter((t) => txTypeFilter === 'all' || t.type === txTypeFilter);

      body.innerHTML = `
        <div class="card card-pad mb-4">
          <div class="toolbar" style="margin-bottom:0">
            <div class="toolbar-filters">
              <select class="form-control" id="adm-tx-type" style="width:auto">
                <option value="all" ${txTypeFilter === 'all' ? 'selected' : ''}>Semua Tipe Transaksi</option>
                <option value="subscription" ${txTypeFilter === 'subscription' ? 'selected' : ''}>Subscription Organisasi</option>
                <option value="ticket" ${txTypeFilter === 'ticket' ? 'selected' : ''}>Tiket Acara</option>
              </select>
            </div>
            <button type="button" class="btn btn-outline" id="adm-tx-csv">${Icons.download} Export CSV (${filtered.length})</button>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Deskripsi</th>
                  <th>Tipe</th>
                  <th>Metode (Simulasi)</th>
                  <th>Nominal</th>
                  <th>Status</th>
                  <th>Waktu</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (t) => `
                  <tr>
                    <td class="tabular-nums text-xs">${UI.esc(t.id)}</td>
                    <td class="font-medium">${UI.esc(t.description)}</td>
                    <td><span class="badge ${t.type === 'subscription' ? 'badge-purple' : 'badge-info'}">${UI.esc(t.type)}</span></td>
                    <td class="text-sm text-secondary">${UI.esc(t.method)}</td>
                    <td class="tabular-nums font-semibold">${UI.formatMoney(t.amount)}</td>
                    <td><span class="badge badge-success">${UI.esc(t.status)}</span></td>
                    <td class="text-xs text-muted">${UI.formatDateTime(t.createdAt)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('adm-tx-type').addEventListener('change', (e) => {
        txTypeFilter = e.target.value;
        draw();
      });

      document.getElementById('adm-tx-csv').addEventListener('click', () => {
        DB.exportCSV(
          `transactions-eventify-${new Date().toISOString().slice(0, 10)}.csv`,
          ['ID', 'Deskripsi', 'Tipe', 'Metode', 'Nominal', 'Status', 'Waktu'],
          filtered.map((t) => [t.id, t.description, t.type, t.method, t.amount, t.status, t.createdAt])
        );
        UI.toast('Riwayat transaksi diekspor ke CSV.', 'success');
      });
    }

    draw();
  }

  return { render };
})();
