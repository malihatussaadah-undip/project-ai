window.Eventify = window.Eventify || {};

window.Eventify.ParticipantPage = (function () {
  const { Icons, UI, DB, QR, PDF } = window.Eventify;

  function render(container, user, state = {}) {
    let currentTab = state.tab || 'explore';
    let searchQ = '';
    let catFilter = 'all';
    let orgFilter = 'all';
    let dateFilter = '';

    const navItems = [
      { id: 'explore', label: 'Explore Events', icon: Icons.compass },
      { id: 'registrations', label: 'My Registrations', icon: Icons.calendar },
      { id: 'tickets', label: 'QR Code Tickets', icon: Icons.qr },
      { id: 'certificates', label: 'My Certificates', icon: Icons.award },
      { id: 'profile', label: 'Profile Settings', icon: Icons.settings }
    ];

    function getContext() {
      const db = DB.load();
      const freshUser = db.users.find((u) => u.id === user.id) || user;
      const myRegs = db.registrations.filter(
        (r) => r.userId === freshUser.id || r.email.toLowerCase() === freshUser.email.toLowerCase()
      );
      const regIds = new Set(myRegs.map((r) => r.id));
      const myCerts = db.certificates.filter((c) => regIds.has(c.registrationId));
      return { db, freshUser, myRegs, myCerts };
    }

    function draw() {
      const ctx = getContext();
      const { freshUser, myRegs, myCerts } = ctx;
      const activeTitle = navItems.find((n) => n.id === currentTab)?.label || 'Explore Events';

      container.innerHTML = `
        <div class="dash-shell">
          <div class="sidebar-overlay" id="part-sidebar-overlay"></div>
          <aside class="sidebar" id="part-sidebar">
            <div class="sidebar-header">
              <a href="#home" class="brand-logo">
                <span class="brand-mark">${Icons.logo}</span>
                <span>Eventify</span>
              </a>
              <span class="badge badge-info">Peserta</span>
            </div>

            <div style="padding:12px 14px;border-bottom:1px solid var(--border-light)">
              <div class="font-semibold text-sm truncate">${UI.esc(freshUser.name)}</div>
              <div class="text-xs text-muted truncate">${UI.esc(freshUser.campus)}</div>
              <div class="text-xs text-muted truncate">${UI.esc(freshUser.faculty)}</div>
            </div>

            <nav class="sidebar-nav">
              <div class="sidebar-section-label">Dashboard Peserta</div>
              ${navItems
                .map((item) => {
                  const badgeCount =
                    item.id === 'tickets'
                      ? myRegs.length
                      : item.id === 'certificates'
                      ? myCerts.length
                      : null;
                  return `
                  <button type="button" class="sidebar-item ${currentTab === item.id ? 'active' : ''}" data-part-tab="${item.id}">
                    ${item.icon}
                    <span>${item.label}</span>
                    ${badgeCount !== null ? `<span class="sidebar-badge">${badgeCount}</span>` : ''}
                  </button>
                `;
                })
                .join('')}
            </nav>

            <div class="sidebar-footer">
              <a href="#home" class="sidebar-item mb-1">${Icons.home}<span>Halaman Utama</span></a>
              <button type="button" class="sidebar-item" id="part-logout-btn" style="color:var(--danger)">
                ${Icons.logout}<span>Keluar</span>
              </button>
            </div>
          </aside>

          <div class="dash-main">
            <header class="topbar">
              <div class="topbar-left">
                <button type="button" class="icon-btn mobile-menu-btn" id="part-mobile-menu" aria-label="Menu">
                  ${Icons.menu}
                </button>
                <h1 class="topbar-title">${activeTitle}</h1>
              </div>
              <div class="topbar-right">
                <span class="badge badge-purple">${myRegs.length} Tiket Aktif</span>
                <div class="avatar" style="width:34px;height:34px;font-size:0.78rem">${UI.initials(freshUser.name)}</div>
              </div>
            </header>

            <main class="dash-content" id="part-tab-body"></main>
          </div>
        </div>
      `;

      const sidebar = document.getElementById('part-sidebar');
      const overlay = document.getElementById('part-sidebar-overlay');
      const closeDrawer = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      };
      document.getElementById('part-mobile-menu').addEventListener('click', () => {
        sidebar.classList.add('open');
        overlay.classList.add('open');
      });
      overlay.addEventListener('click', closeDrawer);

      container.querySelectorAll('[data-part-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeDrawer();
          currentTab = btn.dataset.partTab;
          draw();
        });
      });

      document.getElementById('part-logout-btn').addEventListener('click', () => {
        DB.setSession(null);
        UI.toast('Anda telah keluar dari akun.', 'info');
        window.location.hash = '#home';
      });

      const body = document.getElementById('part-tab-body');
      if (currentTab === 'explore') renderExplore(body, ctx);
      else if (currentTab === 'registrations') renderRegistrations(body, ctx);
      else if (currentTab === 'tickets') renderTickets(body, ctx);
      else if (currentTab === 'certificates') renderCertificates(body, ctx);
      else if (currentTab === 'profile') renderProfile(body, ctx);
    }

    // 1. Explore Events
    function renderExplore(body, ctx) {
      const { db, freshUser, myRegs } = ctx;
      const published = db.events.filter((e) => e.status === 'published');
      const filtered = published.filter((ev) => {
        const org = DB.getOrgById(db, ev.orgId);
        const q = searchQ.trim().toLowerCase();
        const matchQ =
          !q ||
          ev.name.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          (org && org.name.toLowerCase().includes(q));
        const matchCat = catFilter === 'all' || ev.category === catFilter;
        const matchOrg = orgFilter === 'all' || ev.orgId === orgFilter;
        const matchDate = !dateFilter || ev.date === dateFilter;
        return matchQ && matchCat && matchOrg && matchDate;
      });

      body.innerHTML = `
        <div class="card card-pad mb-6">
          <div class="toolbar" style="margin-bottom:0">
            <div class="search-input-wrap flex-1" style="min-width:220px">
              ${Icons.search}
              <input type="text" class="form-control" id="p-exp-search" placeholder="Cari seminar, workshop, kompetisi..." value="${UI.esc(searchQ)}" />
            </div>
            <div class="toolbar-filters">
              <select class="form-control" id="p-exp-cat" style="width:auto">
                <option value="all">Semua Kategori</option>
                ${DB.CATEGORIES.map((c) => `<option value="${c}" ${catFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <select class="form-control" id="p-exp-org" style="width:auto">
                <option value="all">Semua Penyelenggara</option>
                ${db.organizations.map((o) => `<option value="${o.id}" ${orgFilter === o.id ? 'selected' : ''}>${UI.esc(o.name)}</option>`).join('')}
              </select>
              <input type="date" class="form-control" id="p-exp-date" style="width:auto" value="${UI.esc(dateFilter)}" />
              ${
                searchQ || catFilter !== 'all' || orgFilter !== 'all' || dateFilter
                  ? `<button type="button" class="btn btn-ghost btn-sm" id="p-exp-reset">Reset</button>`
                  : ''
              }
            </div>
          </div>
        </div>

        ${
          filtered.length
            ? `
          <div class="events-grid">
            ${filtered
              .map((ev) => {
                const org = DB.getOrgById(db, ev.orgId);
                const regs = DB.getEventRegistrations(db, ev.id);
                const already = myRegs.find((r) => r.eventId === ev.id);
                const pct = Math.min(100, Math.round((regs.length / Math.max(1, ev.quota)) * 100));
                return `
                <div class="card card-hover event-card">
                  <div class="event-poster">
                    <img src="${UI.esc(ev.posterUrl)}" alt="${UI.esc(ev.name)}" />
                    <div class="event-poster-badges">
                      <span class="badge badge-purple">${UI.esc(ev.category)}</span>
                      <span class="badge ${ev.price > 0 ? 'badge-warning' : 'badge-success'}">${UI.formatIDR(ev.price)}</span>
                    </div>
                  </div>
                  <div class="event-card-body">
                    <div class="text-xs font-medium text-primary mb-1">${UI.esc(org ? org.name : 'Organisasi Kampus')}</div>
                    <h3 style="font-size:1.02rem;font-weight:600;line-height:1.35">${UI.esc(ev.name)}</h3>
                    <div class="event-meta">
                      <div class="event-meta-row">${Icons.calendar} <span>${UI.formatDate(ev.date)} • ${UI.esc(ev.startTime)} WIB</span></div>
                      <div class="event-meta-row">${Icons.mapPin} <span class="truncate">${UI.esc(ev.location)}</span></div>
                      <div class="event-meta-row">${Icons.users} <span>${regs.length} / ${ev.quota} peserta</span></div>
                    </div>
                    <div class="progress-track mb-4"><div class="progress-fill" style="width:${pct}%"></div></div>
                    <div class="flex gap-2 mt-auto">
                      ${
                        already
                          ? `<button type="button" class="btn btn-secondary flex-1" data-open-ticket="${already.id}">${Icons.qr} Lihat Tiket QR</button>`
                          : `<button type="button" class="btn btn-primary flex-1" data-quick-reg="${ev.id}">Daftar Sekarang</button>`
                      }
                      <a href="#event/${ev.id}" class="btn btn-outline">${Icons.eye}</a>
                    </div>
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        `
            : `<div class="card empty-state"><div class="empty-icon">${Icons.compass}</div><h3>Tidak ada acara yang cocok</h3><p class="text-sm mt-1">Coba kata kunci atau filter lain.</p></div>`
        }
      `;

      const sEl = document.getElementById('p-exp-search');
      sEl.addEventListener('input', (e) => {
        searchQ = e.target.value;
        draw();
        const n = document.getElementById('p-exp-search');
        if (n) {
          n.focus();
          n.setSelectionRange(n.value.length, n.value.length);
        }
      });
      document.getElementById('p-exp-cat').addEventListener('change', (e) => {
        catFilter = e.target.value;
        draw();
      });
      document.getElementById('p-exp-org').addEventListener('change', (e) => {
        orgFilter = e.target.value;
        draw();
      });
      document.getElementById('p-exp-date').addEventListener('change', (e) => {
        dateFilter = e.target.value;
        draw();
      });
      const rBtn = document.getElementById('p-exp-reset');
      if (rBtn) {
        rBtn.addEventListener('click', () => {
          searchQ = '';
          catFilter = 'all';
          orgFilter = 'all';
          dateFilter = '';
          draw();
        });
      }

      body.querySelectorAll('[data-open-ticket]').forEach((b) =>
        b.addEventListener('click', () => {
          currentTab = 'tickets';
          draw();
        })
      );

      body.querySelectorAll('[data-quick-reg]').forEach((b) => {
        b.addEventListener('click', () => {
          const ev = db.events.find((e) => e.id === b.dataset.quickReg);
          if (!ev) return;
          const regs = DB.getEventRegistrations(db, ev.id);
          if (regs.length >= ev.quota) {
            UI.toast('Maaf, kuota acara sudah penuh.', 'warning');
            return;
          }
          UI.openModal({
            title: `Daftar: ${ev.name}`,
            bodyHtml: `
              <form id="p-reg-modal-form">
                <div class="form-group">
                  <label class="form-label">Nama Lengkap</label>
                  <input type="text" class="form-control" id="pr-name" required value="${UI.esc(freshUser.name)}" />
                </div>
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" class="form-control" id="pr-email" required value="${UI.esc(freshUser.email)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">No. Telepon</label>
                    <input type="tel" class="form-control" id="pr-phone" required value="${UI.esc(freshUser.phone)}" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Universitas / Fakultas</label>
                  <input type="text" class="form-control" id="pr-campus" required value="${UI.esc(`${freshUser.campus} — ${freshUser.faculty}`)}" />
                </div>
                ${
                  ev.price > 0
                    ? `
                  <div class="card card-pad mb-4" style="background:var(--bg-page)">
                    <div class="flex justify-between text-sm font-semibold mb-2">
                      <span>Harga Tiket</span>
                      <span class="text-primary">${UI.formatIDR(ev.price)}</span>
                    </div>
                    <select class="form-control" id="pr-pay-method">
                      <option value="QRIS (Simulasi)">QRIS (Simulasi Instan)</option>
                      <option value="GoPay (Simulasi)">GoPay (Simulasi)</option>
                      <option value="Virtual Account BCA (Simulasi)">Virtual Account BCA (Simulasi)</option>
                    </select>
                    <span class="form-hint">Simulasi pembayaran demo.</span>
                  </div>
                `
                    : ''
                }
                <button type="submit" class="btn btn-primary w-full">
                  ${ev.price > 0 ? `Konfirmasi & Simulasi Bayar (${UI.formatIDR(ev.price)})` : 'Konfirmasi Pendaftaran'}
                </button>
              </form>
            `,
            onMount: () => {
              document.getElementById('p-reg-modal-form').addEventListener('submit', (e) => {
                e.preventDefault();
                const latest = DB.load();
                const fullName = document.getElementById('pr-name').value.trim();
                const email = document.getElementById('pr-email').value.trim();
                const phone = document.getElementById('pr-phone').value.trim();
                const campusFaculty = document.getElementById('pr-campus').value.trim();

                const suffix = Math.floor(100 + Math.random() * 900);
                const firstWord = fullName.split(/\s+/)[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'USER';
                const ticketCode = `${ev.id.toUpperCase().replace('-', '')}-${firstWord}-${suffix}`;

                latest.registrations.push({
                  id: DB.uid('reg'),
                  eventId: ev.id,
                  userId: freshUser.id,
                  fullName,
                  email,
                  phone,
                  campusFaculty,
                  ticketCode,
                  qrPayload: `EVENTIFY|${ticketCode}|${ev.id}`,
                  paymentStatus: ev.price > 0 ? 'paid' : 'free',
                  attendanceStatus: 'registered',
                  registeredAt: new Date().toISOString(),
                  checkedInAt: null
                });
                if (ev.price > 0) {
                  latest.transactions.unshift({
                    id: DB.uid('trx'),
                    orgId: ev.orgId,
                    userId: freshUser.id,
                    type: 'ticket',
                    description: `Tiket ${ev.name} (${fullName})`,
                    plan: null,
                    amount: ev.price,
                    method: document.getElementById('pr-pay-method').value,
                    status: 'completed',
                    createdAt: new Date().toISOString()
                  });
                }
                DB.addActivity(latest, ev.orgId, `${fullName} mendaftar pada ${ev.name}`, 'registration');
                DB.save(latest);
                UI.closeModal();
                UI.toast('Berhasil mendaftar! QR Ticket siap di tab QR Code Tickets.', 'success');
                currentTab = 'tickets';
                draw();
              });
            }
          });
        });
      });
    }

    // 2. My Registrations
    function renderRegistrations(body, ctx) {
      const { db, myRegs } = ctx;
      body.innerHTML = `
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Acara</th>
                  <th>Tanggal</th>
                  <th>Kode Tiket</th>
                  <th>Pembayaran</th>
                  <th>Kehadiran</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  myRegs.length
                    ? myRegs
                        .map((r) => {
                          const ev = db.events.find((e) => e.id === r.eventId);
                          const org = ev ? DB.getOrgById(db, ev.orgId) : null;
                          return `
                          <tr>
                            <td>
                              <div class="font-semibold">${UI.esc(ev ? ev.name : 'Event Dihapus')}</div>
                              <div class="text-xs text-muted">${UI.esc(org ? org.name : '')}</div>
                            </td>
                            <td class="text-sm">${ev ? UI.formatDate(ev.date) : '-'}</td>
                            <td class="tabular-nums text-xs font-semibold">${UI.esc(r.ticketCode)}</td>
                            <td><span class="badge ${r.paymentStatus === 'paid' ? 'badge-success' : r.paymentStatus === 'pending' ? 'badge-warning' : 'badge-neutral'}">${UI.esc(r.paymentStatus)}</span></td>
                            <td><span class="badge ${r.attendanceStatus === 'checked_in' ? 'badge-success' : 'badge-info'}">${r.attendanceStatus === 'checked_in' ? 'Checked In' : 'Registered'}</span></td>
                            <td class="text-right">
                              <div class="flex gap-2 justify-end">
                                ${
                                  r.paymentStatus === 'pending'
                                    ? `<button type="button" class="btn btn-primary btn-sm" data-pay-reg="${r.id}">Bayar (Simulasi)</button>`
                                    : ''
                                }
                                <button type="button" class="btn btn-outline btn-sm" data-view-tkt="${r.id}">${Icons.qr} Tiket</button>
                                ${
                                  r.attendanceStatus !== 'checked_in'
                                    ? `<button type="button" class="btn btn-danger-soft btn-sm" data-cancel-reg="${r.id}">Batalkan</button>`
                                    : ''
                                }
                              </div>
                            </td>
                          </tr>
                        `;
                        })
                        .join('')
                    : `<tr><td colspan="6"><div class="empty-state">Anda belum mendaftar acara apa pun.</div></td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      body.querySelectorAll('[data-view-tkt]').forEach((b) =>
        b.addEventListener('click', () => {
          currentTab = 'tickets';
          draw();
        })
      );

      body.querySelectorAll('[data-pay-reg]').forEach((b) =>
        b.addEventListener('click', () => {
          const latest = DB.load();
          const reg = latest.registrations.find((r) => r.id === b.dataset.payReg);
          if (reg) {
            reg.paymentStatus = 'paid';
            DB.save(latest);
            UI.toast('Simulasi pembayaran tiket selesai!', 'success');
            draw();
          }
        })
      );

      body.querySelectorAll('[data-cancel-reg]').forEach((b) =>
        b.addEventListener('click', () => {
          UI.confirmDialog({
            title: 'Batalkan Pendaftaran?',
            message: 'Tiket QR Anda untuk acara ini akan dihapus.',
            confirmLabel: 'Ya, Batalkan',
            danger: true,
            onConfirm: () => {
              const latest = DB.load();
              latest.registrations = latest.registrations.filter((r) => r.id !== b.dataset.cancelReg);
              DB.save(latest);
              UI.toast('Pendaftaran dibatalkan.', 'info');
              draw();
            }
          });
        })
      );
    }

    // 3. My Tickets & QR Code
    function renderTickets(body, ctx) {
      const { db, myRegs } = ctx;
      if (!myRegs.length) {
        body.innerHTML = `
          <div class="card empty-state">
            <div class="empty-icon">${Icons.qr}</div>
            <h3>Belum Ada Tiket Acara</h3>
            <p class="text-sm mt-1 mb-4">Jelajahi acara kampus dan daftar untuk mendapatkan E-Ticket QR Code Anda.</p>
            <button type="button" class="btn btn-primary" id="tkt-go-explore">Explore Events</button>
          </div>
        `;
        document.getElementById('tkt-go-explore').addEventListener('click', () => {
          currentTab = 'explore';
          draw();
        });
        return;
      }

      body.innerHTML = `
        <div class="flex flex-wrap gap-6">
          ${myRegs
            .map((r) => {
              const ev = db.events.find((e) => e.id === r.eventId);
              const org = ev ? DB.getOrgById(db, ev.orgId) : null;
              return `
              <div class="ticket-pass" style="flex:1;min-width:300px">
                <div class="ticket-pass-head">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <span class="badge" style="background:rgba(255,255,255,0.2);color:#FFFFFF">${UI.esc(ev ? ev.category : 'Event')}</span>
                    <span class="badge ${r.attendanceStatus === 'checked_in' ? 'badge-success' : 'badge-warning'}">
                      ${r.attendanceStatus === 'checked_in' ? 'Checked In' : 'Siap Check-in'}
                    </span>
                  </div>
                  <h3 style="color:#FFFFFF;font-size:1.1rem;font-weight:700;line-height:1.35">${UI.esc(ev ? ev.name : '-')}</h3>
                  <div class="text-xs mt-1" style="color:rgba(255,255,255,0.85)">${UI.esc(org ? org.name : '')}</div>
                </div>
                <div class="ticket-pass-body">
                  <div class="text-sm text-secondary mb-3">
                    <div>${ev ? UI.formatDate(ev.date) : '-'} • ${ev ? UI.esc(ev.startTime) : ''} WIB</div>
                    <div class="text-xs text-muted mt-1">${ev ? UI.esc(ev.location) : ''}</div>
                  </div>
                  <div style="display:inline-flex;padding:12px;border:1px solid var(--border);border-radius:14px;background:#FFFFFF">
                    <canvas id="tkt-qr-${r.id}"></canvas>
                  </div>
                  <div class="mt-3 font-bold text-sm tabular-nums">${UI.esc(r.ticketCode)}</div>
                  <div class="text-xs text-muted">${UI.esc(r.fullName)}</div>
                  <div class="ticket-divider"></div>
                  <div class="flex gap-2 justify-center">
                    <button type="button" class="btn btn-outline btn-sm" data-dl-tkt-pdf="${r.id}">${Icons.download} PDF</button>
                    <button type="button" class="btn btn-outline btn-sm" data-dl-tkt-png="${r.id}">${Icons.download} PNG</button>
                  </div>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      `;

      myRegs.forEach((r) => {
        const c = document.getElementById(`tkt-qr-${r.id}`);
        if (c) QR.drawToCanvas(c, r.qrPayload || r.ticketCode, 190);
      });

      body.querySelectorAll('[data-dl-tkt-pdf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = myRegs.find((x) => x.id === btn.dataset.dlTktPdf);
          const c = document.getElementById(`tkt-qr-${r.id}`);
          if (c) {
            PDF.downloadCanvasAsPDF(c, `QR-Ticket-${r.ticketCode}.pdf`);
            UI.toast('Tiket QR PDF berhasil diunduh.', 'success');
          }
        });
      });

      body.querySelectorAll('[data-dl-tkt-png]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = myRegs.find((x) => x.id === btn.dataset.dlTktPng);
          const c = document.getElementById(`tkt-qr-${r.id}`);
          if (c) {
            PDF.downloadCanvasAsPNG(c, `QR-Ticket-${r.ticketCode}.png`);
            UI.toast('Tiket QR PNG berhasil diunduh.', 'success');
          }
        });
      });
    }

    // 4. My Certificates
    function renderCertificates(body, ctx) {
      const { myCerts } = ctx;
      if (!myCerts.length) {
        body.innerHTML = `
          <div class="card empty-state">
            <div class="empty-icon">${Icons.award}</div>
            <h3>Belum Ada E-Certificate</h3>
            <p class="text-sm mt-1">Sertifikat akan muncul otomatis di sini setelah Anda melakukan check-in dan penyelenggara menerbitkan sertifikat.</p>
          </div>
        `;
        return;
      }

      body.innerHTML = `
        <div class="events-grid">
          ${myCerts
            .map(
              (c) => `
            <div class="card card-pad flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <span class="badge badge-success">Terverifikasi</span>
                  <span class="text-xs text-muted tabular-nums">${UI.esc(c.certNumber)}</span>
                </div>
                <h3 style="font-size:1.05rem;font-weight:600;margin-bottom:6px">${UI.esc(c.eventName)}</h3>
                <div class="text-xs text-muted">Penyelenggara: ${UI.esc(c.organizerName)}</div>
                <div class="text-xs text-muted mt-1">Penerima: <strong>${UI.esc(c.recipientName)}</strong></div>
                <div class="text-xs text-muted mt-1">Diterbitkan: ${UI.formatDate(c.issuedAt)}</div>
              </div>
              <div class="flex gap-2">
                <button type="button" class="btn btn-outline btn-sm flex-1" data-p-cert-prev="${c.id}">${Icons.eye} Preview</button>
                <button type="button" class="btn btn-primary btn-sm flex-1" data-p-cert-pdf="${c.id}">${Icons.download} Download PDF</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      body.querySelectorAll('[data-p-cert-prev]').forEach((b) => {
        b.addEventListener('click', () => {
          const cert = myCerts.find((c) => c.id === b.dataset.pCertPrev);
          UI.openModal({
            title: `Preview Sertifikat — ${cert.eventName}`,
            size: 'lg',
            bodyHtml: `<div class="cert-preview-wrap"><canvas id="p-cert-modal-canvas"></canvas></div>`,
            footerHtml: `
              <button type="button" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Tutup</button>
              <button type="button" class="btn btn-primary" id="p-cert-modal-dl">${Icons.download} Download PDF</button>
            `,
            onMount: () => {
              const canvas = document.getElementById('p-cert-modal-canvas');
              UI.drawCertificateCanvas(canvas, { ...cert, issuedDate: UI.formatDate(cert.issuedAt) });
              document.getElementById('p-cert-modal-dl').addEventListener('click', () => {
                PDF.downloadCanvasAsPDF(canvas, `Certificate-${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
                UI.toast('Sertifikat PDF berhasil diunduh!', 'success');
              });
            }
          });
        });
      });

      body.querySelectorAll('[data-p-cert-pdf]').forEach((b) => {
        b.addEventListener('click', () => {
          const cert = myCerts.find((c) => c.id === b.dataset.pCertPdf);
          const offCanvas = document.createElement('canvas');
          UI.drawCertificateCanvas(offCanvas, { ...cert, issuedDate: UI.formatDate(cert.issuedAt) }, () => {
            PDF.downloadCanvasAsPDF(offCanvas, `Certificate-${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
            UI.toast('Sertifikat PDF berhasil diunduh!', 'success');
          });
        });
      });
    }

    // 5. Profile Settings
    function renderProfile(body, ctx) {
      const { freshUser } = ctx;
      body.innerHTML = `
        <div class="card card-pad" style="max-width:620px">
          <h2 style="font-size:1.15rem;font-weight:700;margin-bottom:16px">Profile Settings</h2>
          <form id="part-profile-form">
            <div class="form-group">
              <label class="form-label">Nama Lengkap</label>
              <input type="text" class="form-control" id="pp-name" required value="${UI.esc(freshUser.name)}" />
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="pp-email" required value="${UI.esc(freshUser.email)}" />
              </div>
              <div class="form-group">
                <label class="form-label">No. Telepon / WA</label>
                <input type="tel" class="form-control" id="pp-phone" required value="${UI.esc(freshUser.phone)}" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Universitas / Kampus</label>
                <input type="text" class="form-control" id="pp-campus" required value="${UI.esc(freshUser.campus)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Fakultas / Jurusan</label>
                <input type="text" class="form-control" id="pp-faculty" required value="${UI.esc(freshUser.faculty)}" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Simpan Perubahan Profil</button>
          </form>
        </div>

        <div class="card card-pad mt-6" style="max-width:620px">
          <h2 style="font-size:1.08rem;font-weight:600;margin-bottom:12px">Ubah Password Akun</h2>
          <form id="part-pass-form" class="flex-col gap-3">
            <input type="password" class="form-control" id="pp-new-pass" minlength="3" required placeholder="Password baru (minimal 3 karakter)" />
            <button type="submit" class="btn btn-outline btn-sm" style="align-self:flex-start">Perbarui Password</button>
          </form>
        </div>
      `;

      document.getElementById('part-profile-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const latest = DB.load();
        const target = latest.users.find((u) => u.id === freshUser.id);
        if (target) {
          target.name = document.getElementById('pp-name').value.trim();
          target.email = document.getElementById('pp-email').value.trim();
          target.phone = document.getElementById('pp-phone').value.trim();
          target.campus = document.getElementById('pp-campus').value.trim();
          target.faculty = document.getElementById('pp-faculty').value.trim();
          DB.save(latest);
          UI.toast('Profil Anda berhasil diperbarui!', 'success');
          draw();
        }
      });

      document.getElementById('part-pass-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const np = document.getElementById('pp-new-pass').value;
        const latest = DB.load();
        const target = latest.users.find((u) => u.id === freshUser.id);
        if (target) {
          target.password = np;
          DB.save(latest);
          document.getElementById('pp-new-pass').value = '';
          UI.toast('Password berhasil diperbarui!', 'success');
        }
      });
    }

    draw();
  }

  return { render };
})();
