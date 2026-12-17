window.Eventify = window.Eventify || {};

window.Eventify.LandingPage = (function () {
  const { Icons, UI, DB, QR, PDF } = window.Eventify;

  function renderNavbar(activeRoute = 'home') {
    const user = DB.getSession();
    return `
      <header class="landing-nav">
        <div class="container landing-nav-inner">
          <a href="#home" class="brand-logo">
            <span class="brand-mark">${Icons.logo}</span>
            <span>Eventify <span class="brand-sub">Campus</span></span>
          </a>

          <nav class="nav-links" id="landing-nav-links">
            <a href="#home" class="nav-link ${activeRoute === 'home' ? 'active' : ''}">Home</a>
            <a href="#explore" class="nav-link ${activeRoute === 'explore' ? 'active' : ''}">Explore Events</a>
            <a href="#home" data-scroll="features-section" class="nav-link">Features</a>
            <a href="#home" data-scroll="pricing-section" class="nav-link">Pricing</a>
          </nav>

          <div class="nav-actions">
            ${
              user
                ? `<button type="button" class="btn btn-primary" data-go-dashboard>Buka Dashboard</button>`
                : `
                  <a href="#login" class="btn btn-ghost">Login</a>
                  <a href="#register" class="btn btn-primary">Get Started</a>
                `
            }
            <button type="button" class="icon-btn mobile-menu-btn" id="landing-mobile-toggle" aria-label="Menu">
              ${Icons.menu}
            </button>
          </div>
        </div>
      </header>
    `;
  }

  function renderFooter() {
    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="brand-logo" style="color:#FFFFFF;margin-bottom:14px">
                <span class="brand-mark">${Icons.logo}</span>
                <span>Eventify <span style="color:#A78BFA;font-weight:500;font-size:0.8em">Campus</span></span>
              </div>
              <p class="text-sm" style="color:#94A3B8;max-width:300px;line-height:1.65">
                Platform SaaS terpadu untuk BEM, HIMA, UKM, komunitas, dan kepanitiaan kampus dalam mengelola acara dari registrasi hingga e-sertifikat.
              </p>
            </div>
            <div>
              <div class="footer-title">Navigasi</div>
              <ul class="footer-links">
                <li><a href="#home">Home</a></li>
                <li><a href="#explore">Explore Events</a></li>
                <li><a href="#home" data-scroll="features-section">Features</a></li>
                <li><a href="#home" data-scroll="pricing-section">Pricing</a></li>
              </ul>
            </div>
            <div>
              <div class="footer-title">Platform</div>
              <ul class="footer-links">
                <li><a href="#login">Login</a></li>
                <li><a href="#register">Daftar Organizer</a></li>
                <li><a href="#register">Daftar Peserta</a></li>
                <li><a href="#login">Demo Accounts</a></li>
              </ul>
            </div>
            <div>
              <div class="footer-title">Kontak & Sosial</div>
              <ul class="footer-links">
                <li><a href="mailto:hello@eventifycampus.id">hello@eventifycampus.id</a></li>
                <li><span>Jakarta & Bandung, Indonesia</span></li>
                <li class="flex gap-2 mt-2">
                  <button type="button" class="btn btn-sm btn-outline" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.14);color:#E2E8F0" data-social="Instagram @eventifycampus">Instagram</button>
                  <button type="button" class="btn btn-sm btn-outline" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.14);color:#E2E8F0" data-social="LinkedIn Eventify Campus">LinkedIn</button>
                </li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2026 Eventify Campus. Prototype SaaS Manajemen Acara Kampus.</span>
            <span>Dibuat untuk BEM, HIMA, UKM & Kepanitiaan Mahasiswa</span>
          </div>
        </div>
      </footer>
    `;
  }

  function bindNavEvents(root) {
    const mobileBtn = root.querySelector('#landing-mobile-toggle');
    const navLinks = root.querySelector('#landing-nav-links');
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener('click', () => {
        navLinks.classList.toggle('mobile-open');
      });
    }

    root.querySelectorAll('[data-scroll]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = el.getAttribute('data-scroll');
        if (window.location.hash !== '#home' && window.location.hash !== '') {
          window.location.hash = '#home';
          setTimeout(() => {
            const target = document.getElementById(targetId);
            if (target) target.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        } else {
          const target = document.getElementById(targetId);
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        }
        if (navLinks) navLinks.classList.remove('mobile-open');
      });
    });

    const goDash = root.querySelector('[data-go-dashboard]');
    if (goDash) {
      goDash.addEventListener('click', () => {
        window.Eventify.App.navigateToRoleHome();
      });
    }

    root.querySelectorAll('[data-social]').forEach((btn) => {
      btn.addEventListener('click', () => {
        UI.toast(`Tautan sosial media demo: ${btn.dataset.social}`, 'info');
      });
    });
  }

  function renderHome(container) {
    const db = DB.load();
    const publishedEvents = db.events.filter((e) => e.status === 'published').slice(0, 3);

    const features = [
      {
        id: 'create',
        icon: Icons.calendar,
        title: 'Event Creation & Management',
        desc: 'Buat halaman acara, atur jadwal, kuota, harga tiket, hingga status publish hanya dalam beberapa menit.',
        highlights: ['Form pembuatan event lengkap & poster otomatis', 'Kontrol Publish / Unpublish dan Edit kapan saja', 'Link registrasi publik & template broadcast WhatsApp'],
        orgTab: 'create',
        ctaLabel: 'Buka Form Create Event'
      },
      {
        id: 'registration',
        icon: Icons.ticket,
        title: 'Online Registration',
        desc: 'Link pendaftaran instan tanpa Google Forms. Peserta langsung mendapat konfirmasi dan e-ticket unik.',
        highlights: ['Pendaftaran langsung tanpa akun atau lewat akun peserta', 'Validasi kuota & batas pendaftaran otomatis', 'Langsung menerbitkan E-Ticket QR Code unik'],
        publicRoute: '#event/evt-101',
        ctaLabel: 'Coba Pendaftaran Online'
      },
      {
        id: 'participants',
        icon: Icons.users,
        title: 'Participant Database',
        desc: 'Data peserta tersimpan rapi otomatis lengkap dengan pencarian, filter status, dan ekspor CSV.',
        highlights: ['Pencarian instan berdasarkan nama, email, kampus, & kode tiket', 'Filter status pembayaran & status kehadiran', 'Export data peserta ke file CSV sekali klik'],
        orgTab: 'participants',
        ctaLabel: 'Buka Database Peserta'
      },
      {
        id: 'attendance',
        icon: Icons.qr,
        title: 'QR Code Attendance',
        desc: 'Scan QR Code tiket peserta di pintu masuk untuk check-in real-time tanpa risiko tiket ganda.',
        highlights: ['Pemindai kamera, input kode manual, & simulasi scan', 'Validasi anti-duplikasi (QR tidak dapat dipakai 2 kali)', 'Waktu check-in tercatat otomatis di dashboard'],
        orgTab: 'attendance',
        ctaLabel: 'Buka QR Attendance Scanner'
      },
      {
        id: 'certificates',
        icon: Icons.award,
        title: 'Automated E-Certificate',
        desc: 'Desain posisi nama pada template sertifikat dan terbitkan PDF otomatis untuk peserta yang hadir.',
        highlights: ['Pilih template bawaan atau unggah desain sertifikat sendiri', 'Atur posisi X/Y, ukuran font, & warna nama secara live', 'Generate massal & unduh sertifikat format PDF'],
        orgTab: 'certificates',
        ctaLabel: 'Buka Studio E-Certificate'
      },
      {
        id: 'analytics',
        icon: Icons.chart,
        title: 'Event Analytics',
        desc: 'Pantau jumlah pendaftar, tingkat check-in, dan performa setiap acara lewat grafik yang informatif.',
        highlights: ['Metrik Views, Conversion Rate, & Attendance Rate', 'Grafik batang perbandingan pendaftar vs check-in', 'Distribusi kategori acara & tabel performa'],
        orgTab: 'analytics',
        ctaLabel: 'Buka Event Analytics'
      },
      {
        id: 'ai-planner',
        icon: Icons.sparkles,
        title: 'AI Event Planner',
        desc: 'Simulasi asisten AI untuk menyusun checklist persiapan, timeline acara, dan kebutuhan divisi panitia.',
        highlights: ['Rekomendasi checklist persiapan H-30 hingga Hari-H', 'Susunan rundown kegiatan otomatis sesuai konsep', 'Estimasi jumlah personel tiap divisi panitia (Mode Simulasi)'],
        orgTab: 'ai',
        aiTab: 'planner',
        ctaLabel: 'Coba AI Event Planner'
      },
      {
        id: 'ai-proposal',
        icon: Icons.fileText,
        title: 'AI Proposal Assistant',
        desc: 'Hasilkan draf proposal kegiatan dan penawaran sponsor yang siap diedit sesuai kebutuhan organisasi.',
        highlights: ['Menyusun latar belakang, tujuan, & paket sponsorship', 'Editor teks interaktif yang dapat langsung diubah', 'Salin ke clipboard atau unduh sebagai file .TXT (Mode Simulasi)'],
        orgTab: 'ai',
        aiTab: 'proposal',
        ctaLabel: 'Coba AI Proposal Assistant'
      }
    ];

    const steps = [
      { num: 1, title: 'Create Your Event', desc: 'Isi detail acara, kuota, tanggal, lokasi, dan unggah poster.' },
      { num: 2, title: 'Publish Registration', desc: 'Aktifkan pendaftaran dan bagikan link ke grup mahasiswa.' },
      { num: 3, title: 'Manage Participants', desc: 'Pantau pendaftar, verifikasi pembayaran, dan ekspor data.' },
      { num: 4, title: 'Track Attendance', desc: 'Pindai QR Code peserta saat acara berlangsung.' },
      { num: 5, title: 'Analyze Results', desc: 'Terbitkan e-sertifikat dan evaluasi metrik kehadiran.' }
    ];

    const testimonials = [
      {
        quote: '“Sebelumnya panitia kami kewalahan menyinkronkan Google Form dengan spreadsheet dan broadcast WA. Dengan Eventify Campus, check-in 300 peserta seminar selesai kurang dari 20 menit.”',
        name: 'Naufal Hakim',
        org: 'Ketua BEM Fakultas Teknik (Demo Content)',
        initials: 'NH'
      },
      {
        quote: '“Fitur generator E-Certificate dan filter peserta yang benar-benar hadir sangat menghemat waktu divisi acara kami. Tidak ada lagi salah ketik nama peserta satu per satu.”',
        name: 'Putri Amelia',
        org: 'Sekretaris HIMA Informatika (Demo Content)',
        initials: 'PA'
      },
      {
        quote: '“AI Proposal Assistant membantu tim sponsorship kami menyusun kerangka proposal dalam 5 menit sebelum disesuaikan dengan kebutuhan sponsor lokal.”',
        name: 'Kevin Pratama',
        org: 'Koordinator UKM Kewirausahaan (Demo Content)',
        initials: 'KP'
      }
    ];

    container.innerHTML = `
      ${renderNavbar('home')}

      <main>
        <!-- HERO -->
        <section class="hero-section">
          <div class="container hero-grid">
            <div>
              <div class="hero-pill">
                ${Icons.sparkles}
                <span>Platform Manajemen Acara Kampus #1</span>
              </div>
              <h1 class="hero-title">Every Event, One Platform.</h1>
              <p class="hero-subtitle">
                Simplify your campus event management. Create, organize, and manage every event in one place.
              </p>
              <div class="hero-cta">
                <a href="#register" class="btn btn-primary btn-lg">
                  Get Started Free ${Icons.arrowRight}
                </a>
                <a href="#explore" class="btn btn-outline btn-lg">
                  Explore Events
                </a>
              </div>
              <div class="hero-trust">
                <div class="hero-trust-item">${Icons.checkCircle} <span>Tanpa install ribet</span></div>
                <div class="hero-trust-item">${Icons.checkCircle} <span>QR Tiket & E-Sertifikat</span></div>
                <div class="hero-trust-item">${Icons.checkCircle} <span>Cocok untuk BEM, HIMA & UKM</span></div>
              </div>
            </div>

            <!-- Dashboard Illustration -->
            <div class="hero-mockup" aria-label="Ilustrasi Dashboard Eventify Campus">
              <div class="mockup-topbar">
                <div class="mockup-dots"><span></span><span></span><span></span></div>
                <span class="badge badge-purple">Organizer Workspace</span>
              </div>
              <div class="mockup-body">
                <div class="mockup-kpi-row">
                  <div class="mockup-kpi">
                    <div class="mockup-kpi-label">Active Events</div>
                    <div class="mockup-kpi-val tabular-nums">5</div>
                  </div>
                  <div class="mockup-kpi">
                    <div class="mockup-kpi-label">Total Peserta</div>
                    <div class="mockup-kpi-val tabular-nums text-primary">1.240</div>
                  </div>
                  <div class="mockup-kpi">
                    <div class="mockup-kpi-label">QR Check-in</div>
                    <div class="mockup-kpi-val tabular-nums" style="color:var(--success)">92%</div>
                  </div>
                </div>
                <div class="mockup-card mb-4">
                  <div class="flex items-center justify-between">
                    <div>
                      <div class="text-xs text-muted">Pertumbuhan Peserta per Event</div>
                      <div class="font-semibold text-sm">Campus Tech Summit & Bootcamp</div>
                    </div>
                    <span class="badge badge-success">+28% bulan ini</span>
                  </div>
                  <div class="mockup-bars">
                    <div class="mockup-bar" style="height:42%"></div>
                    <div class="mockup-bar" style="height:58%"></div>
                    <div class="mockup-bar" style="height:72%"></div>
                    <div class="mockup-bar active" style="height:95%"></div>
                    <div class="mockup-bar" style="height:64%"></div>
                    <div class="mockup-bar active" style="height:85%"></div>
                  </div>
                </div>
                <div class="mockup-card flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div class="kpi-icon">${Icons.qr}</div>
                    <div>
                      <div class="font-semibold text-sm">QR Attendance Live</div>
                      <div class="text-xs text-muted">Nadia Putri • Checked In 08:45 WIB</div>
                    </div>
                  </div>
                  <span class="badge badge-success">Verified</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- PROBLEM & SOLUTION -->
        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="section-eyebrow">Problem & Solution</span>
              <h2 class="section-title">Tinggalkan Cara Lama yang Tersebar di Banyak Aplikasi</h2>
              <p class="section-desc">
                Panitia kampus sering kehilangan waktu karena harus berpindah-pindah antar platform yang tidak saling terhubung.
              </p>
            </div>

            <div class="ps-grid">
              <div class="ps-card">
                <span class="badge badge-danger mb-2">Sebelum Eventify</span>
                <h3 style="font-size:1.25rem;font-weight:600">Alur Terpecah & Rawan Human Error</h3>
                <div class="ps-list">
                  <div class="ps-item">
                    <span class="ps-icon bad">${Icons.x}</span>
                    <span>Pendaftaran pakai <strong>Google Forms</strong>, lalu data harus dirapikan manual di <strong>Google Sheets</strong>.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon bad">${Icons.x}</span>
                    <span>Konfirmasi peserta dikirim satu per satu lewat <strong>WhatsApp</strong>, rawan terlewat saat peserta membludak.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon bad">${Icons.x}</span>
                    <span>Presensi masih memakai absen kertas atau link rawan titip absen.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon bad">${Icons.x}</span>
                    <span>Sertifikat dibuat manual dan diunggah ke folder <strong>Google Drive</strong> tanpa kontrol akses.</span>
                  </div>
                </div>
              </div>

              <div class="ps-card solution">
                <span class="badge badge-purple mb-2">Dengan Eventify Campus</span>
                <h3 style="font-size:1.25rem;font-weight:600">Satu Platform Terintegrasi dari Awal hingga Evaluasi</h3>
                <div class="ps-list">
                  <div class="ps-item">
                    <span class="ps-icon good">${Icons.check}</span>
                    <span>Buat event dan form pendaftaran otomatis dengan kuota & deadline real-time.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon good">${Icons.check}</span>
                    <span>Database peserta tersinkron otomatis lengkap dengan filter status & ekspor CSV sekali klik.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon good">${Icons.check}</span>
                    <span>Tiket QR Code unik anti-duplikasi untuk presensi cepat dan akurat di lokasi acara.</span>
                  </div>
                  <div class="ps-item">
                    <span class="ps-icon good">${Icons.check}</span>
                    <span>E-Sertifikat PDF otomatis masuk ke dashboard peserta yang telah melakukan check-in.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- FEATURES -->
        <section class="section section-gray" id="features-section">
          <div class="container">
            <div class="section-header">
              <span class="section-eyebrow">Features</span>
              <h2 class="section-title">Semua yang Dibutuhkan Panitia & Organisasi Kampus</h2>
              <p class="section-desc">
                Dirancang khusus mengikuti alur kerja BEM, HIMA, UKM, komunitas mahasiswa, dan kepanitiaan acara.
              </p>
            </div>
            <div class="features-grid">
              ${features
                .map(
                  (f) => `
                <button type="button" class="card card-hover feature-card" data-feature-id="${f.id}">
                  <div class="feature-icon">${f.icon}</div>
                  <h3 class="feature-title">${f.title}</h3>
                  <p class="feature-desc">${f.desc}</p>
                  <span class="feature-action">Gunakan Fitur ${Icons.arrowRight}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- HOW IT WORKS -->
        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="section-eyebrow">How It Works</span>
              <h2 class="section-title">Lima Langkah Mengelola Acara Tanpa Ribet</h2>
            </div>
            <div class="steps-grid">
              ${steps
                .map(
                  (s) => `
                <div class="step-card">
                  <div class="step-num">${s.num}</div>
                  <h3 style="font-size:0.98rem;font-weight:600;margin-bottom:6px">${s.title}</h3>
                  <p class="text-sm text-secondary">${s.desc}</p>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- FEATURED EVENTS PREVIEW -->
        <section class="section section-gray">
          <div class="container">
            <div class="flex items-center justify-between flex-wrap gap-4 mb-6">
              <div>
                <span class="section-eyebrow">Live Campus Events</span>
                <h2 style="font-size:1.75rem;font-weight:700">Acara Kampus yang Sedang Dibuka</h2>
              </div>
              <a href="#explore" class="btn btn-outline">Lihat Semua Acara ${Icons.arrowRight}</a>
            </div>
            <div class="events-grid">
              ${publishedEvents.map((ev) => renderPublicEventCard(ev, db)).join('')}
            </div>
          </div>
        </section>

        <!-- PRICING -->
        <section class="section" id="pricing-section">
          <div class="container">
            <div class="section-header">
              <span class="section-eyebrow">Pricing</span>
              <h2 class="section-title">Paket Fleksibel untuk Setiap Skala Organisasi</h2>
              <p class="section-desc">
                Mulai gratis untuk acara kecil, lalu upgrade kapan saja saat organisasi Anda membutuhkan QR Attendance dan E-Certificate otomatis.
              </p>
            </div>
            <div class="pricing-grid">
              ${['free', 'pro', 'business']
                .map((planId) => {
                  const p = DB.PLANS[planId];
                  const isPro = planId === 'pro';
                  return `
                  <div class="card pricing-card ${isPro ? 'featured' : ''}">
                    ${isPro ? `<span class="pricing-popular">Paling Populer</span>` : ''}
                    <div class="font-semibold text-primary text-sm">${p.name.toUpperCase()}</div>
                    <div class="pricing-price tabular-nums">${planId === 'free' ? 'Rp0' : UI.formatMoney(p.price)}<span>/bulan</span></div>
                    <p class="text-sm text-muted">
                      ${
                        planId === 'free'
                          ? 'Ideal untuk komunitas kecil & uji coba acara perdana.'
                          : planId === 'pro'
                          ? 'Terbaik untuk HIMA, UKM, dan kepanitiaan aktif.'
                          : 'Untuk BEM, fakultas, dan festival kampus berskala besar.'
                      }
                    </p>
                    <ul class="pricing-features">
                      ${p.features.map((feat) => `<li>${Icons.check} <span>${feat}</span></li>`).join('')}
                    </ul>
                    <button type="button" class="btn ${isPro ? 'btn-primary' : 'btn-outline'} w-full" data-subscribe-plan="${planId}">
                      Subscribe
                    </button>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        </section>

        <!-- TESTIMONIALS -->
        <section class="section section-gray">
          <div class="container">
            <div class="section-header">
              <span class="section-eyebrow">Demo Testimonials</span>
              <h2 class="section-title">Dipercaya oleh Penggerak Organisasi Mahasiswa</h2>
              <p class="text-xs text-muted">Catatan: Testimonial di bawah ini adalah contoh konten simulasi (demo content).</p>
            </div>
            <div class="testimonials-grid">
              ${testimonials
                .map(
                  (t) => `
                <div class="card testimonial-card">
                  <div>
                    <span class="badge badge-neutral mb-2">Demo Content</span>
                    <p class="testimonial-quote">${t.quote}</p>
                  </div>
                  <div class="flex items-center gap-3">
                    <div class="avatar">${t.initials}</div>
                    <div>
                      <div class="font-semibold text-sm">${t.name}</div>
                      <div class="text-xs text-muted">${t.org}</div>
                    </div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </section>
      </main>

      ${renderFooter()}
    `;

    bindNavEvents(container);

    container.querySelectorAll('[data-feature-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const feat = features.find((f) => f.id === card.dataset.featureId);
        if (!feat) return;

        const currentUser = DB.getSession();

        // Direct action if already signed in as organizer and using an organizer module
        if (feat.orgTab && currentUser && currentUser.role === 'organizer') {
          window.Eventify.App.goTo('organizer', { tab: feat.orgTab, aiTab: feat.aiTab });
          return;
        }

        UI.openModal({
          title: feat.title,
          bodyHtml: `
            <div class="flex items-start gap-4 mb-4">
              <div class="feature-icon" style="margin-bottom:0;flex-shrink:0">${feat.icon}</div>
              <p class="text-sm text-secondary" style="line-height:1.6">${UI.esc(feat.desc)}</p>
            </div>
            <div class="card card-pad mb-4" style="background:var(--bg-page)">
              <div class="text-xs font-semibold text-primary mb-2">Yang bisa langsung Anda gunakan:</div>
              <ul class="pricing-features" style="margin:0;gap:8px">
                ${feat.highlights.map((h) => `<li>${Icons.check} <span>${UI.esc(h)}</span></li>`).join('')}
              </ul>
            </div>
            ${
              feat.orgTab
                ? `<p class="text-xs text-muted">Klik tombol di bawah untuk langsung membuka workspace <strong>Organizer Demo (BEM FTI • Paket Pro)</strong> pada fitur ini.</p>`
                : `<p class="text-xs text-muted">Fitur pendaftaran online dapat langsung dicoba di halaman acara publik tanpa perlu login.</p>`
            }
          `,
          footerHtml: `
            <button type="button" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Tutup</button>
            ${
              feat.publicRoute
                ? `
                  <a href="#explore" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Jelajahi Semua Acara</a>
                  <button type="button" class="btn btn-primary" id="feat-launch-btn">${UI.esc(feat.ctaLabel)} ${Icons.arrowRight}</button>
                `
                : `
                  <a href="#login" class="btn btn-outline" onclick="Eventify.UI.closeModal()">Login Akun Sendiri</a>
                  <button type="button" class="btn btn-primary" id="feat-launch-btn">${UI.esc(feat.ctaLabel)} ${Icons.arrowRight}</button>
                `
            }
          `,
          onMount: () => {
            const launchBtn = document.getElementById('feat-launch-btn');
            if (!launchBtn) return;
            launchBtn.addEventListener('click', () => {
              UI.closeModal();
              if (feat.publicRoute) {
                window.location.hash = feat.publicRoute;
                return;
              }
              const latestDb = DB.load();
              const demoOrgUser = latestDb.users.find((u) => u.role === 'organizer' && u.status === 'active');
              if (!demoOrgUser) {
                window.location.hash = '#login';
                return;
              }
              DB.setSession(demoOrgUser.id);
              UI.toast(`Masuk sebagai Demo Organizer (${demoOrgUser.name}) — membuka ${feat.title}.`, 'success');
              window.Eventify.App.goTo('organizer', { tab: feat.orgTab, aiTab: feat.aiTab });
            });
          }
        });
      });
    });

    container.querySelectorAll('[data-subscribe-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const planId = btn.dataset.subscribePlan;
        const user = DB.getSession();
        if (user && user.role === 'organizer') {
          window.Eventify.App.goTo('organizer', { tab: 'subscription', checkoutPlan: planId });
        } else if (user) {
          UI.toast('Paket langganan dikhususkan untuk akun Organizer. Silakan masuk sebagai Organizer.', 'warning');
        } else {
          sessionStorage.setItem('eventify_pending_plan', planId);
          UI.toast(`Silakan login atau daftar sebagai Organizer untuk berlangganan paket ${DB.PLANS[planId].name}.`, 'info');
          window.location.hash = '#register';
        }
      });
    });
  }

  function renderPublicEventCard(ev, db) {
    const org = DB.getOrgById(db, ev.orgId);
    const regs = DB.getEventRegistrations(db, ev.id);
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
          <h3 style="font-size:1.05rem;font-weight:600;line-height:1.35">${UI.esc(ev.name)}</h3>
          <div class="event-meta">
            <div class="event-meta-row">${Icons.calendar} <span>${UI.formatDate(ev.date)} • ${UI.esc(ev.startTime)}–${UI.esc(ev.endTime)} WIB</span></div>
            <div class="event-meta-row">${Icons.mapPin} <span class="truncate">${UI.esc(ev.location)}</span></div>
            <div class="event-meta-row">${Icons.users} <span>${regs.length} / ${ev.quota} peserta (${pct}%)</span></div>
          </div>
          <div class="progress-track mb-4">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <a href="#event/${ev.id}" class="btn btn-primary w-full mt-auto">Lihat Detail & Daftar</a>
        </div>
      </div>
    `;
  }

  function renderExplore(container) {
    const db = DB.load();
    let search = '';
    let category = 'all';
    let organizer = 'all';
    let dateFilter = '';

    function draw() {
      const published = db.events.filter((e) => e.status === 'published');
      const filtered = published.filter((ev) => {
        const org = DB.getOrgById(db, ev.orgId);
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          ev.name.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q) ||
          (org && org.name.toLowerCase().includes(q));
        const matchCat = category === 'all' || ev.category === category;
        const matchOrg = organizer === 'all' || ev.orgId === organizer;
        const matchDate = !dateFilter || ev.date === dateFilter;
        return matchQ && matchCat && matchOrg && matchDate;
      });

      container.innerHTML = `
        ${renderNavbar('explore')}
        <main class="section" style="padding:48px 0;background:var(--bg-page);min-height:calc(100vh - 200px)">
          <div class="container">
            <div class="mb-6">
              <span class="section-eyebrow">Explore Campus Events</span>
              <h1 style="font-size:2rem;font-weight:700">Temukan Acara Kampus Terbaik</h1>
              <p class="text-secondary">Cari seminar, workshop, kompetisi, hingga festival dari berbagai organisasi mahasiswa.</p>
            </div>

            <div class="card card-pad mb-6">
              <div class="toolbar" style="margin-bottom:0">
                <div class="search-input-wrap flex-1" style="min-width:240px">
                  ${Icons.search}
                  <input type="text" id="exp-search" class="form-control" placeholder="Cari nama acara, lokasi, atau penyelenggara..." value="${UI.esc(search)}" />
                </div>
                <div class="toolbar-filters">
                  <select id="exp-cat" class="form-control" style="width:auto">
                    <option value="all">Semua Kategori</option>
                    ${DB.CATEGORIES.map((c) => `<option value="${c}" ${category === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                  <select id="exp-org" class="form-control" style="width:auto">
                    <option value="all">Semua Penyelenggara</option>
                    ${db.organizations.map((o) => `<option value="${o.id}" ${organizer === o.id ? 'selected' : ''}>${UI.esc(o.name)}</option>`).join('')}
                  </select>
                  <input type="date" id="exp-date" class="form-control" style="width:auto" value="${UI.esc(dateFilter)}" />
                  ${
                    search || category !== 'all' || organizer !== 'all' || dateFilter
                      ? `<button type="button" class="btn btn-ghost btn-sm" id="exp-reset">Reset</button>`
                      : ''
                  }
                </div>
              </div>
            </div>

            ${
              filtered.length
                ? `<div class="events-grid">${filtered.map((ev) => renderPublicEventCard(ev, db)).join('')}</div>`
                : `<div class="card empty-state"><div class="empty-icon">${Icons.calendar}</div><h3>Tidak ada acara yang cocok</h3><p class="text-sm mt-1">Coba ubah kata kunci atau filter pencarian Anda.</p></div>`
            }
          </div>
        </main>
        ${renderFooter()}
      `;

      bindNavEvents(container);

      const sEl = document.getElementById('exp-search');
      sEl.addEventListener('input', (e) => {
        search = e.target.value;
        draw();
        const next = document.getElementById('exp-search');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
      document.getElementById('exp-cat').addEventListener('change', (e) => {
        category = e.target.value;
        draw();
      });
      document.getElementById('exp-org').addEventListener('change', (e) => {
        organizer = e.target.value;
        draw();
      });
      document.getElementById('exp-date').addEventListener('change', (e) => {
        dateFilter = e.target.value;
        draw();
      });
      const resetBtn = document.getElementById('exp-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          search = '';
          category = 'all';
          organizer = 'all';
          dateFilter = '';
          draw();
        });
      }
    }

    draw();
  }

  function renderPublicEventDetail(container, eventId) {
    const db = DB.load();
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) {
      container.innerHTML = `
        ${renderNavbar('explore')}
        <div class="container section text-center">
          <h2>Acara tidak ditemukan</h2>
          <p class="text-muted mt-2 mb-6">Link acara mungkin sudah dihapus atau tidak valid.</p>
          <a href="#explore" class="btn btn-primary">Kembali ke Explore Events</a>
        </div>
        ${renderFooter()}
      `;
      bindNavEvents(container);
      return;
    }

    // Increment view count once per view
    ev.views = (ev.views || 0) + 1;
    DB.save(db);

    const org = DB.getOrgById(db, ev.orgId);
    const regs = DB.getEventRegistrations(db, ev.id);
    const currentUser = DB.getSession();
    const existingReg = currentUser
      ? regs.find((r) => r.userId === currentUser.id || r.email.toLowerCase() === currentUser.email.toLowerCase())
      : null;
    const isFull = regs.length >= ev.quota;
    const isClosed = ev.status !== 'published';

    container.innerHTML = `
      ${renderNavbar('explore')}
      <main style="background:var(--bg-page);padding:40px 0;min-height:calc(100vh - 200px)">
        <div class="container">
          <div class="mb-4 flex items-center justify-between flex-wrap gap-3">
            <a href="#explore" class="btn btn-outline btn-sm">← Kembali ke Explore Events</a>
            <button type="button" class="btn btn-outline btn-sm" id="pub-share-btn">${Icons.share} Bagikan Link Acara</button>
          </div>

          <div class="dash-grid-2">
            <div class="flex-col gap-6">
              <div class="card" style="overflow:hidden">
                <div style="height:280px;background:var(--secondary)">
                  <img src="${UI.esc(ev.posterUrl)}" alt="${UI.esc(ev.name)}" style="width:100%;height:100%;object-fit:cover" />
                </div>
                <div class="card-pad">
                  <div class="flex items-center gap-2 flex-wrap mb-3">
                    <span class="badge badge-purple">${UI.esc(ev.category)}</span>
                    <span class="badge ${ev.price > 0 ? 'badge-warning' : 'badge-success'}">${UI.formatIDR(ev.price)}</span>
                    ${isClosed ? `<span class="badge badge-neutral">Draft / Belum Dipublikasi</span>` : ''}
                  </div>
                  <h1 style="font-size:1.75rem;font-weight:700;margin-bottom:12px">${UI.esc(ev.name)}</h1>
                  <p class="text-secondary" style="line-height:1.7;white-space:pre-line">${UI.esc(ev.description)}</p>

                  <div class="form-grid-2 mt-6" style="padding-top:20px;border-top:1px solid var(--border-light)">
                    <div class="flex items-start gap-3">
                      <div class="kpi-icon">${Icons.calendar}</div>
                      <div>
                        <div class="text-xs text-muted">Tanggal & Waktu</div>
                        <div class="font-semibold text-sm">${UI.formatDate(ev.date)}</div>
                        <div class="text-xs text-secondary">${UI.esc(ev.startTime)} – ${UI.esc(ev.endTime)} WIB</div>
                      </div>
                    </div>
                    <div class="flex items-start gap-3">
                      <div class="kpi-icon">${Icons.mapPin}</div>
                      <div>
                        <div class="text-xs text-muted">Lokasi Acara</div>
                        <div class="font-semibold text-sm">${UI.esc(ev.location)}</div>
                      </div>
                    </div>
                    <div class="flex items-start gap-3">
                      <div class="kpi-icon">${Icons.building}</div>
                      <div>
                        <div class="text-xs text-muted">Penyelenggara</div>
                        <div class="font-semibold text-sm">${UI.esc(org ? org.name : '-')}</div>
                        <div class="text-xs text-secondary">${UI.esc(org ? org.campus : '')}</div>
                      </div>
                    </div>
                    <div class="flex items-start gap-3">
                      <div class="kpi-icon">${Icons.users}</div>
                      <div>
                        <div class="text-xs text-muted">Contact Person</div>
                        <div class="font-semibold text-sm">${UI.esc(ev.contactName)}</div>
                        <div class="text-xs text-secondary">${UI.esc(ev.contactPhone)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Registration Panel -->
            <div>
              <div class="card card-pad" style="position:sticky;top:92px">
                <div class="flex items-center justify-between mb-3">
                  <span class="font-semibold">Pendaftaran Online</span>
                  <span class="text-sm font-bold text-primary">${UI.formatIDR(ev.price)}</span>
                </div>
                <div class="flex items-center justify-between text-xs text-muted mb-2">
                  <span>Kuota Terisi: ${regs.length} / ${ev.quota}</span>
                  <span>Batas daftar: ${UI.formatDate(ev.deadline)}</span>
                </div>
                <div class="progress-track mb-5">
                  <div class="progress-fill" style="width:${Math.min(100, Math.round((regs.length / Math.max(1, ev.quota)) * 100))}%"></div>
                </div>

                <div id="pub-reg-area">
                  ${
                    existingReg
                      ? renderRegisteredTicketBox(existingReg, ev)
                      : isClosed
                      ? `<div class="badge badge-warning w-full justify-center" style="padding:12px">Pendaftaran acara ini belum dibuka.</div>`
                      : isFull
                      ? `<div class="badge badge-danger w-full justify-center" style="padding:12px">Maaf, kuota peserta sudah penuh.</div>`
                      : `
                        <form id="pub-reg-form">
                          <div class="form-group">
                            <label class="form-label">Nama Lengkap <span class="req">*</span></label>
                            <input type="text" class="form-control" id="reg-fullname" required value="${UI.esc(currentUser ? currentUser.name : '')}" placeholder="Contoh: Nadia Putri" />
                          </div>
                          <div class="form-group">
                            <label class="form-label">Email Mahasiswa <span class="req">*</span></label>
                            <input type="email" class="form-control" id="reg-email" required value="${UI.esc(currentUser ? currentUser.email : '')}" placeholder="nama@mahasiswa.ac.id" />
                          </div>
                          <div class="form-group">
                            <label class="form-label">Nomor WhatsApp / Telepon <span class="req">*</span></label>
                            <input type="tel" class="form-control" id="reg-phone" required value="${UI.esc(currentUser ? currentUser.phone : '')}" placeholder="0812xxxxxxxx" />
                          </div>
                          <div class="form-group">
                            <label class="form-label">Asal Universitas / Fakultas <span class="req">*</span></label>
                            <input type="text" class="form-control" id="reg-campus" required value="${UI.esc(currentUser ? `${currentUser.campus} — ${currentUser.faculty}` : '')}" placeholder="Universitas Nusantara — Informatika" />
                          </div>
                          ${
                            ev.price > 0
                              ? `
                            <div class="form-group">
                              <label class="form-label">Metode Pembayaran (Simulasi)</label>
                              <select class="form-control" id="reg-pay-method">
                                <option value="QRIS (Simulasi)">QRIS (Simulasi Instan)</option>
                                <option value="GoPay (Simulasi)">GoPay / E-Wallet (Simulasi)</option>
                                <option value="Virtual Account BCA (Simulasi)">Virtual Account BCA (Simulasi)</option>
                              </select>
                              <span class="form-hint">Simulasi pembayaran demo — tidak melakukan penagihan nyata.</span>
                            </div>
                          `
                              : ''
                          }
                          <button type="submit" class="btn btn-primary w-full btn-lg">
                            ${ev.price > 0 ? `Daftar & Simulasi Bayar (${UI.formatIDR(ev.price)})` : 'Daftar Sekarang & Dapatkan Tiket QR'}
                          </button>
                        </form>
                      `
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      ${renderFooter()}
    `;

    bindNavEvents(container);

    const shareBtn = document.getElementById('pub-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        UI.toast('Link pendaftaran acara berhasil disalin!', 'success');
      });
    }

    if (existingReg) {
      mountTicketQR(existingReg);
    }

    const regForm = document.getElementById('pub-reg-form');
    if (regForm) {
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fullName = document.getElementById('reg-fullname').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const campusFaculty = document.getElementById('reg-campus').value.trim();

        if (!fullName || !email || !phone || !campusFaculty) {
          UI.toast('Mohon lengkapi semua data pendaftaran.', 'error');
          return;
        }

        const latestDb = DB.load();
        const duplicate = latestDb.registrations.find(
          (r) => r.eventId === ev.id && r.email.toLowerCase() === email.toLowerCase()
        );
        if (duplicate) {
          UI.toast('Email ini sudah terdaftar pada acara tersebut.', 'warning');
          return;
        }

        const suffix = Math.floor(100 + Math.random() * 900);
        const firstWord = fullName.split(/\s+/)[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'USER';
        const ticketCode = `${ev.id.toUpperCase().replace('-', '')}-${firstWord}-${suffix}`;
        const matchedUser = latestDb.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

        const newReg = {
          id: DB.uid('reg'),
          eventId: ev.id,
          userId: currentUser ? currentUser.id : matchedUser ? matchedUser.id : null,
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
        };

        latestDb.registrations.push(newReg);
        if (ev.price > 0) {
          const payMethodEl = document.getElementById('reg-pay-method');
          latestDb.transactions.unshift({
            id: DB.uid('trx'),
            orgId: ev.orgId,
            userId: newReg.userId,
            type: 'ticket',
            description: `Tiket ${ev.name} (${fullName})`,
            plan: null,
            amount: ev.price,
            method: payMethodEl ? payMethodEl.value : 'QRIS (Simulasi)',
            status: 'completed',
            createdAt: new Date().toISOString()
          });
        }
        DB.addActivity(latestDb, ev.orgId, `${fullName} mendaftar pada ${ev.name}`, 'registration');
        DB.save(latestDb);

        UI.toast('Pendaftaran berhasil! Tiket QR Code Anda siap digunakan.', 'success');
        const area = document.getElementById('pub-reg-area');
        area.innerHTML = renderRegisteredTicketBox(newReg, ev);
        mountTicketQR(newReg);
      });
    }
  }

  function renderRegisteredTicketBox(reg, ev) {
    return `
      <div class="text-center">
        <span class="badge badge-success mb-3">Terdaftar • E-Ticket Aktif</span>
        <div class="font-semibold mb-1">${UI.esc(reg.fullName)}</div>
        <div class="text-xs text-muted mb-4">${UI.esc(reg.campusFaculty)}</div>
        <div style="display:inline-flex;padding:14px;border:1px solid var(--border);border-radius:14px;background:#FFFFFF">
          <canvas id="pub-ticket-qr"></canvas>
        </div>
        <div class="mt-3 font-semibold text-sm tabular-nums">${UI.esc(reg.ticketCode)}</div>
        <p class="text-xs text-muted mt-1 mb-4">Tunjukkan QR Code ini kepada panitia saat check-in di lokasi acara.</p>
        <div class="flex gap-2 justify-center flex-wrap">
          <button type="button" class="btn btn-outline btn-sm" id="pub-dl-qr-pdf">${Icons.download} Download QR PDF</button>
          ${
            DB.getSession()
              ? `<button type="button" class="btn btn-primary btn-sm" id="pub-go-tickets">Lihat Tiket Saya</button>`
              : `<a href="#login" class="btn btn-primary btn-sm">Masuk Dashboard Peserta</a>`
          }
        </div>
      </div>
    `;
  }

  function mountTicketQR(reg) {
    const canvas = document.getElementById('pub-ticket-qr');
    if (canvas) {
      QR.drawToCanvas(canvas, reg.qrPayload || reg.ticketCode, 180);
    }
    const dlBtn = document.getElementById('pub-dl-qr-pdf');
    if (dlBtn && canvas) {
      dlBtn.addEventListener('click', () => {
        PDF.downloadCanvasAsPDF(canvas, `Ticket-${reg.ticketCode}.pdf`);
        UI.toast('Tiket QR PDF berhasil diunduh.', 'success');
      });
    }
    const goTickets = document.getElementById('pub-go-tickets');
    if (goTickets) {
      goTickets.addEventListener('click', () => window.Eventify.App.navigateToRoleHome());
    }
  }

  return {
    renderHome,
    renderExplore,
    renderPublicEventDetail
  };
})();
