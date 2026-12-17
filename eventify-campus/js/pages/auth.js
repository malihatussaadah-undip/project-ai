window.Eventify = window.Eventify || {};

window.Eventify.AuthPage = (function () {
  const { Icons, UI, DB } = window.Eventify;

  function renderAside() {
    return `
      <aside class="auth-aside">
        <div>
          <a href="#home" class="brand-logo" style="color:#FFFFFF">
            <span class="brand-mark" style="background:rgba(255,255,255,0.18)">${Icons.logo}</span>
            <span>Eventify <span style="color:#E9D5FF;font-weight:500;font-size:0.8em">Campus</span></span>
          </a>
        </div>
        <div style="position:relative;z-index:2">
          <span class="badge" style="background:rgba(255,255,255,0.16);color:#FFFFFF;margin-bottom:16px">SaaS Manajemen Acara Kampus</span>
          <h2 style="color:#FFFFFF;font-size:2rem;line-height:1.25;margin-bottom:14px">
            Kelola Acara Organisasi Mahasiswa Lebih Rapi & Terukur.
          </h2>
          <p style="color:rgba(255,255,255,0.85);font-size:0.95rem;line-height:1.65;max-width:420px">
            Dari pembuatan halaman acara, registrasi peserta, QR Code check-in, hingga E-Certificate PDF otomatis — semua terhubung dalam satu platform.
          </p>
        </div>
        <div style="position:relative;z-index:2;font-size:0.82rem;color:rgba(255,255,255,0.75)">
          © 2026 Eventify Campus • Prototype Demo
        </div>
      </aside>
    `;
  }

  function renderLogin(container) {
    container.innerHTML = `
      <div class="auth-shell">
        ${renderAside()}
        <main class="auth-main">
          <div class="auth-card">
            <div class="flex items-center justify-between mb-6">
              <a href="#home" class="text-xs font-medium text-muted">← Kembali ke Home</a>
              <span class="badge badge-purple">Login</span>
            </div>
            <h1 style="font-size:1.55rem;font-weight:700;margin-bottom:6px">Masuk ke Eventify Campus</h1>
            <p class="text-sm text-muted mb-6">Gunakan akun Anda atau coba langsung menggunakan akun demo di bawah.</p>

            <form id="login-form">
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="login-email" required placeholder="nama@kampus.ac.id" />
              </div>
              <div class="form-group">
                <div class="flex items-center justify-between">
                  <label class="form-label">Password</label>
                  <a href="#forgot-password" class="text-xs font-medium text-primary">Lupa Password?</a>
                </div>
                <input type="password" class="form-control" id="login-pass" required placeholder="••••••••" />
              </div>
              <button type="submit" class="btn btn-primary w-full btn-lg">Masuk ke Dashboard</button>
            </form>

            <div class="demo-box">
              <div class="text-xs font-semibold text-secondary mb-2">Akun Demo Sekali Klik (Untuk Pengujian):</div>
              <div class="flex-col gap-2">
                <button type="button" class="btn btn-outline btn-sm justify-between w-full" data-demo-email="bem.fti@kampus.ac.id" data-demo-pass="123">
                  <span><strong>Organizer</strong> (BEM FTI • Pro Plan)</span>
                  <span class="text-xs text-primary">Masuk →</span>
                </button>
                <button type="button" class="btn btn-outline btn-sm justify-between w-full" data-demo-email="nadia.putri@mahasiswa.ac.id" data-demo-pass="123">
                  <span><strong>Participant</strong> (Nadia Putri • Mahasiswa)</span>
                  <span class="text-xs text-primary">Masuk →</span>
                </button>
                <button type="button" class="btn btn-outline btn-sm justify-between w-full" data-demo-email="admin@eventifycampus.id" data-demo-pass="123">
                  <span><strong>Super Admin</strong> (Pengelola Platform)</span>
                  <span class="text-xs text-primary">Masuk →</span>
                </button>
              </div>
            </div>

            <p class="text-center text-sm text-muted mt-6">
              Belum punya akun? <a href="#register" class="text-primary font-semibold">Daftar Gratis</a>
            </p>
          </div>
        </main>
      </div>
    `;

    function doLogin(email, pass) {
      const db = DB.load();
      const user = db.users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === pass
      );
      if (!user) {
        UI.toast('Email atau password tidak sesuai.', 'error');
        return;
      }
      if (user.status !== 'active') {
        UI.toast('Akun Anda sedang dinonaktifkan oleh Super Admin.', 'error');
        return;
      }
      DB.setSession(user.id);
      UI.toast(`Selamat datang kembali, ${user.name}!`, 'success');
      const pendingPlan = sessionStorage.getItem('eventify_pending_plan');
      if (pendingPlan && user.role === 'organizer') {
        sessionStorage.removeItem('eventify_pending_plan');
        window.Eventify.App.goTo('organizer', { tab: 'subscription', checkoutPlan: pendingPlan });
      } else {
        window.Eventify.App.navigateToRoleHome();
      }
    }

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      doLogin(document.getElementById('login-email').value, document.getElementById('login-pass').value);
    });

    container.querySelectorAll('[data-demo-email]').forEach((btn) => {
      btn.addEventListener('click', () => {
        doLogin(btn.dataset.demoEmail, btn.dataset.demoPass);
      });
    });
  }

  function renderRegister(container) {
    let selectedRole = sessionStorage.getItem('eventify_pending_plan') ? 'organizer' : 'organizer';

    function draw() {
      container.innerHTML = `
        <div class="auth-shell">
          ${renderAside()}
          <main class="auth-main">
            <div class="auth-card">
              <div class="flex items-center justify-between mb-5">
                <a href="#home" class="text-xs font-medium text-muted">← Kembali ke Home</a>
                <span class="badge badge-purple">Register</span>
              </div>
              <h1 style="font-size:1.5rem;font-weight:700;margin-bottom:6px">Buat Akun Eventify Campus</h1>
              <p class="text-sm text-muted mb-5">Pilih peran Anda untuk mulai mengelola atau mengikuti acara kampus.</p>

              <div class="role-selector">
                <button type="button" class="role-option ${selectedRole === 'organizer' ? 'selected' : ''}" data-role="organizer">
                  <div class="font-semibold text-sm">Organizer</div>
                  <div class="text-xs text-muted mt-1">BEM, HIMA, UKM & Panitia</div>
                </button>
                <button type="button" class="role-option ${selectedRole === 'participant' ? 'selected' : ''}" data-role="participant">
                  <div class="font-semibold text-sm">Participant</div>
                  <div class="text-xs text-muted mt-1">Mahasiswa & Peserta</div>
                </button>
              </div>

              <form id="register-form">
                <div class="form-group">
                  <label class="form-label">Nama Lengkap <span class="req">*</span></label>
                  <input type="text" class="form-control" id="reg-name" required placeholder="Contoh: Andi Wijaya" />
                </div>
                ${
                  selectedRole === 'organizer'
                    ? `
                  <div class="form-grid-2">
                    <div class="form-group">
                      <label class="form-label">Nama Organisasi <span class="req">*</span></label>
                      <input type="text" class="form-control" id="reg-org" required placeholder="BEM / HIMA / UKM" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Tipe</label>
                      <select class="form-control" id="reg-org-type">
                        <option value="BEM">BEM</option>
                        <option value="HIMA">HIMA</option>
                        <option value="UKM">UKM</option>
                        <option value="Komunitas">Komunitas</option>
                        <option value="Kepanitiaan">Kepanitiaan</option>
                      </select>
                    </div>
                  </div>
                `
                    : `
                  <div class="form-group">
                    <label class="form-label">Fakultas / Jurusan <span class="req">*</span></label>
                    <input type="text" class="form-control" id="reg-faculty" required placeholder="Teknik Informatika" />
                  </div>
                `
                }
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label">Universitas / Kampus <span class="req">*</span></label>
                    <input type="text" class="form-control" id="reg-campus" required placeholder="Universitas Nusantara" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">No. WhatsApp <span class="req">*</span></label>
                    <input type="tel" class="form-control" id="reg-phone" required placeholder="0812xxxxxxxx" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Email <span class="req">*</span></label>
                  <input type="email" class="form-control" id="reg-email" required placeholder="email@kampus.ac.id" />
                </div>
                <div class="form-group">
                  <label class="form-label">Password <span class="req">*</span></label>
                  <input type="password" class="form-control" id="reg-pass" required minlength="3" placeholder="Minimal 3 karakter" />
                </div>
                <button type="submit" class="btn btn-primary w-full btn-lg">
                  Daftar sebagai ${selectedRole === 'organizer' ? 'Organizer' : 'Participant'}
                </button>
              </form>

              <p class="text-center text-sm text-muted mt-5">
                Sudah punya akun? <a href="#login" class="text-primary font-semibold">Login di sini</a>
              </p>
            </div>
          </main>
        </div>
      `;

      container.querySelectorAll('[data-role]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRole = btn.dataset.role;
          draw();
        });
      });

      document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const campus = document.getElementById('reg-campus').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-pass').value;

        const db = DB.load();
        if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
          UI.toast('Email ini sudah terdaftar. Silakan login.', 'error');
          return;
        }

        let orgId = null;
        let faculty = '';
        if (selectedRole === 'organizer') {
          const orgName = document.getElementById('reg-org').value.trim();
          const orgType = document.getElementById('reg-org-type').value;
          orgId = DB.uid('org');
          faculty = orgName;
          db.organizations.push({
            id: orgId,
            name: orgName,
            type: orgType,
            campus,
            email,
            phone,
            bio: `${orgType} di ${campus}`,
            verified: false,
            plan: 'free',
            subscriptionStatus: 'active',
            customAccent: '#6C4CE3',
            members: [{ name, email, role: 'Admin Organisasi' }],
            sponsors: [],
            createdAt: new Date().toISOString()
          });
        } else {
          faculty = document.getElementById('reg-faculty').value.trim();
        }

        const newUser = {
          id: DB.uid('usr'),
          name,
          email,
          password,
          role: selectedRole,
          phone,
          campus,
          faculty,
          orgId,
          status: 'active',
          createdAt: new Date().toISOString()
        };
        db.users.push(newUser);
        DB.save(db);
        DB.setSession(newUser.id);

        UI.toast('Registrasi berhasil! Akun Anda siap digunakan.', 'success');
        const pendingPlan = sessionStorage.getItem('eventify_pending_plan');
        if (pendingPlan && selectedRole === 'organizer') {
          sessionStorage.removeItem('eventify_pending_plan');
          window.Eventify.App.goTo('organizer', { tab: 'subscription', checkoutPlan: pendingPlan });
        } else {
          window.Eventify.App.navigateToRoleHome();
        }
      });
    }

    draw();
  }

  function renderForgotPassword(container) {
    let step = 1;
    let targetEmail = '';
    let simOtp = '482910';

    function draw() {
      container.innerHTML = `
        <div class="auth-shell">
          ${renderAside()}
          <main class="auth-main">
            <div class="auth-card">
              <div class="flex items-center justify-between mb-5">
                <a href="#login" class="text-xs font-medium text-muted">← Kembali ke Login</a>
                <span class="badge badge-purple">Reset Password</span>
              </div>
              <h1 style="font-size:1.5rem;font-weight:700;margin-bottom:6px">Lupa Password?</h1>
              <p class="text-sm text-muted mb-6">
                ${
                  step === 1
                    ? 'Masukkan email terdaftar untuk menerima kode verifikasi reset password (simulasi).'
                    : 'Masukkan kode verifikasi dan password baru Anda.'
                }
              </p>

              ${
                step === 1
                  ? `
                <form id="fp-step1">
                  <div class="form-group">
                    <label class="form-label">Email Terdaftar</label>
                    <input type="email" class="form-control" id="fp-email" required placeholder="bem.fti@kampus.ac.id" />
                  </div>
                  <button type="submit" class="btn btn-primary w-full btn-lg">Kirim Kode Verifikasi</button>
                </form>
              `
                  : `
                <div class="badge badge-info mb-4 w-full justify-center" style="padding:10px">
                  Simulasi OTP Email (${UI.esc(targetEmail)}): <strong style="margin-left:4px">${simOtp}</strong>
                </div>
                <form id="fp-step2">
                  <div class="form-group">
                    <label class="form-label">Kode OTP</label>
                    <input type="text" class="form-control" id="fp-otp" required placeholder="Masukkan 6 digit kode" value="${simOtp}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Password Baru</label>
                    <input type="password" class="form-control" id="fp-newpass" required minlength="3" placeholder="Password baru" />
                  </div>
                  <button type="submit" class="btn btn-primary w-full btn-lg">Simpan Password Baru</button>
                </form>
              `
              }
            </div>
          </main>
        </div>
      `;

      if (step === 1) {
        document.getElementById('fp-step1').addEventListener('submit', (e) => {
          e.preventDefault();
          const email = document.getElementById('fp-email').value.trim();
          const db = DB.load();
          const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
          if (!user) {
            UI.toast('Email tidak ditemukan dalam database demo.', 'error');
            return;
          }
          targetEmail = user.email;
          simOtp = String(Math.floor(100000 + Math.random() * 900000));
          step = 2;
          draw();
        });
      } else {
        document.getElementById('fp-step2').addEventListener('submit', (e) => {
          e.preventDefault();
          const otp = document.getElementById('fp-otp').value.trim();
          const newPass = document.getElementById('fp-newpass').value;
          if (otp !== simOtp) {
            UI.toast('Kode OTP tidak cocok.', 'error');
            return;
          }
          const db = DB.load();
          const user = db.users.find((u) => u.email.toLowerCase() === targetEmail.toLowerCase());
          if (user) {
            user.password = newPass;
            DB.save(db);
            UI.toast('Password berhasil diperbarui! Silakan login.', 'success');
            window.location.hash = '#login';
          }
        });
      }
    }

    draw();
  }

  return {
    renderLogin,
    renderRegister,
    renderForgotPassword
  };
})();
