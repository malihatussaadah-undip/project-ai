/* =========================================================
   RESPONLY — RESEARCH PARTICIPANT MANAGEMENT PLATFORM
   Vanilla JS State, Persistence, Charts & Embedded AI Copilot
========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'responly_app_state_v1';

  /* ---------------------------------------------------------
     1. PLAN DEFINITIONS
  --------------------------------------------------------- */
  const PLANS = {
    free: {
      id: 'free',
      name: 'Free',
      priceLabel: 'Rp0',
      period: '/bulan',
      maxProjects: 1,
      maxParticipants: 20,
      tagline: 'Cocok untuk tugas kuliah atau riset awal individu.',
      features: [
        'Maksimal 1 proyek penelitian',
        'Maksimal 20 responden',
        'Filter pencarian responden dasar',
        'Responly AI Assistant bawaan'
      ]
    },
    pro: {
      id: 'pro',
      name: 'Pro',
      priceLabel: 'Rp29.000',
      period: '/bulan',
      maxProjects: 5,
      maxParticipants: 200,
      popular: true,
      tagline: 'Ideal untuk mahasiswa tingkat akhir, tesis, dan peneliti aktif.',
      features: [
        'Maksimal 5 proyek penelitian',
        'Maksimal 200 responden',
        'Filter kriteria lengkap & AI matching',
        'Dashboard analitik & distribusi'
      ]
    },
    team: {
      id: 'team',
      name: 'Research Team',
      priceLabel: 'Rp119.000',
      period: '/bulan',
      maxProjects: 15,
      maxParticipants: 1000,
      tagline: 'Untuk laboratorium kampus, dosen, dan tim riset kolaboratif.',
      features: [
        'Maksimal 15 proyek penelitian',
        'Maksimal 1.000 responden',
        'Semua fitur filter & analitik lanjutan',
        'Prioritas dukungan tim riset'
      ]
    }
  };

  /* ---------------------------------------------------------
     2. DUMMY PARTICIPANT POOL (14 Varied Profiles)
  --------------------------------------------------------- */
  const DUMMY_PARTICIPANTS = [
    {
      id: 'p-01',
      name: 'Aulia Nirmala',
      age: 21,
      gender: 'Perempuan',
      domicile: 'Yogyakarta',
      occupation: 'Mahasiswa S1',
      interest: 'Teknologi & AI',
      tags: ['E-Learning', 'Gen-Z', 'AI Tools'],
      methods: ['Survey', 'Interview'],
      responseRate: '98%',
      availability: 'Fleksibel (Sore / Akhir Pekan)',
      bio: 'Mahasiswi Informatika semester 7 yang aktif mengikuti riset UX dan adopsi teknologi AI di lingkungan kampus.'
    },
    {
      id: 'p-02',
      name: 'Raka Pratama',
      age: 29,
      gender: 'Laki-laki',
      domicile: 'Jakarta',
      occupation: 'Karyawan Swasta',
      interest: 'E-Commerce & Perilaku Konsumen',
      tags: ['Fintech', 'Belanja Online', 'Product'],
      methods: ['Survey', 'Interview'],
      responseRate: '95%',
      availability: 'Malam hari (19.00 - 21.00 WIB)',
      bio: 'Product Analyst di perusahaan ritel digital, terbiasa memberikan insight terstruktur untuk wawancara produk dan perilaku konsumen.'
    },
    {
      id: 'p-03',
      name: 'Dina Salsabila',
      age: 25,
      gender: 'Perempuan',
      domicile: 'Bandung',
      occupation: 'Mahasiswa S2/S3',
      interest: 'Pendidikan',
      tags: ['Kurikulum', 'EdTech', 'Psikologi Belajar'],
      methods: ['Survey', 'Interview'],
      responseRate: '100%',
      availability: 'Setiap hari via Zoom / Form',
      bio: 'Kandidat Magister Pendidikan yang fokus meneliti efektivitas pembelajaran hibrida dan literasi digital guru.'
    },
    {
      id: 'p-04',
      name: 'Bima Kusuma',
      age: 33,
      gender: 'Laki-laki',
      domicile: 'Surabaya',
      occupation: 'Wirausaha',
      interest: 'Ekonomi & Keuangan',
      tags: ['UMKM', 'Pembayaran Digital', 'QRIS'],
      methods: ['Interview', 'Survey'],
      responseRate: '91%',
      availability: 'Senin - Jumat (Siang)',
      bio: 'Pemilik usaha F&B dengan 12 karyawan, aktif menggunakan aplikasi pembukuan digital dan QRIS untuk operasional harian.'
    },
    {
      id: 'p-05',
      name: 'dr. Clarissa Putri',
      age: 31,
      gender: 'Perempuan',
      domicile: 'Jakarta',
      occupation: 'Dosen / Peneliti',
      interest: 'Kesehatan',
      tags: ['Telemedicine', 'Kesehatan Publik', 'Klinis'],
      methods: ['Interview'],
      responseRate: '96%',
      availability: 'Akhir Pekan',
      bio: 'Peneliti kesehatan masyarakat dan praktisi layanan konsultasi medis daring dengan pengalaman riset kualitatif.'
    },
    {
      id: 'p-06',
      name: 'Fajar Hidayat',
      age: 20,
      gender: 'Laki-laki',
      domicile: 'Semarang',
      occupation: 'Mahasiswa S1',
      interest: 'Lingkungan',
      tags: ['Sustainability', 'Kampus Hijau', 'Energi'],
      methods: ['Survey'],
      responseRate: '93%',
      availability: 'Kapan saja (Survey Online)',
      bio: 'Mahasiswa Teknik Lingkungan dan koordinator komunitas pengurangan sampah plastik di Semarang.'
    },
    {
      id: 'p-07',
      name: 'Siti Nurhaliza',
      age: 27,
      gender: 'Perempuan',
      domicile: 'Medan',
      occupation: 'ASN / PNS',
      interest: 'Sosial & Budaya',
      tags: ['Kebijakan Publik', 'Pelayanan Digital', 'Literasi'],
      methods: ['Survey', 'Interview'],
      responseRate: '94%',
      availability: 'Sabtu & Minggu',
      bio: 'Analis kebijakan publik daerah yang tertarik pada riset transformasi layanan pemerintahan digital dan partisipasi warga.'
    },
    {
      id: 'p-08',
      name: 'Kevin Tanuwijaya',
      age: 24,
      gender: 'Laki-laki',
      domicile: 'Bandung',
      occupation: 'Freelancer',
      interest: 'Teknologi & AI',
      tags: ['Remote Work', 'UI/UX', 'AI Tools'],
      methods: ['Survey', 'Interview'],
      responseRate: '97%',
      availability: 'Fleksibel (Work from Anywhere)',
      bio: 'Desainer antarmuka independen yang bekerja dengan klien internasional dan rutin menguji alat kolaborasi berbasis AI.'
    },
    {
      id: 'p-09',
      name: 'Nadia Kartika',
      age: 38,
      gender: 'Perempuan',
      domicile: 'Denpasar',
      occupation: 'Wirausaha',
      interest: 'E-Commerce & Perilaku Konsumen',
      tags: ['UMKM', 'Pariwisata', 'Marketplace'],
      methods: ['Interview', 'Survey'],
      responseRate: '89%',
      availability: 'Selasa & Kamis Sore',
      bio: 'Pelaku ekonomi kreatif yang memasarkan produk kerajinan lokal melalui berbagai platform marketplace nasional.'
    },
    {
      id: 'p-10',
      name: 'Bagus Setiawan',
      age: 22,
      gender: 'Laki-laki',
      domicile: 'Yogyakarta',
      occupation: 'Mahasiswa S1',
      interest: 'Ekonomi & Keuangan',
      tags: ['Investasi Pemula', 'Literasi Keuangan', 'E-Wallet'],
      methods: ['Survey'],
      responseRate: '95%',
      availability: 'Setiap Hari',
      bio: 'Mahasiswa Manajemen Keuangan yang aktif di galeri investasi kampus serta rutin mengikuti survei perilaku keuangan mahasiswa.'
    },
    {
      id: 'p-11',
      name: 'Dr. Hendra Gunawan',
      age: 42,
      gender: 'Laki-laki',
      domicile: 'Surabaya',
      occupation: 'Dosen / Peneliti',
      interest: 'Pendidikan',
      tags: ['Metodologi', 'Higher Education', 'Akademik'],
      methods: ['Interview'],
      responseRate: '97%',
      availability: 'Rabu & Jumat Pagi',
      bio: 'Dosen senior bidang ilmu sosial dengan ketertarikan pada inovasi pedagogi perguruan tinggi dan publikasi ilmiah.'
    },
    {
      id: 'p-12',
      name: 'Maya Anggraini',
      age: 26,
      gender: 'Perempuan',
      domicile: 'Makassar',
      occupation: 'Karyawan Swasta',
      interest: 'Kesehatan',
      tags: ['Nutrisi', 'Gaya Hidup Sehat', 'Aplikasi Kesehatan'],
      methods: ['Survey', 'Interview'],
      responseRate: '92%',
      availability: 'Malam & Akhir Pekan',
      bio: 'Staf HRD perusahaan logistik yang aktif menggunakan aplikasi pelacak kebugaran dan tertarik pada riset well-being pekerja.'
    },
    {
      id: 'p-13',
      name: 'Reza Mahendra',
      age: 30,
      gender: 'Laki-laki',
      domicile: 'Jakarta',
      occupation: 'Karyawan Swasta',
      interest: 'Teknologi & AI',
      tags: ['Cloud', 'Cybersecurity', 'Software Engineer'],
      methods: ['Survey', 'Interview'],
      responseRate: '99%',
      availability: 'Malam Hari',
      bio: 'Backend engineer berpengalaman 6 tahun yang sering menjadi narasumber riset adopsi DevTools dan keamanan data.'
    },
    {
      id: 'p-14',
      name: 'Lestari Wulandari',
      age: 35,
      gender: 'Perempuan',
      domicile: 'Semarang',
      occupation: 'ASN / PNS',
      interest: 'Lingkungan',
      tags: ['Tata Kota', 'Transportasi Hijau', 'Sosial'],
      methods: ['Survey', 'Interview'],
      responseRate: '90%',
      availability: 'Akhir Pekan',
      bio: 'Perencana wilayah kota yang terlibat dalam studi transportasi berkelanjutan dan ruang terbuka hijau perkotaan.'
    }
  ];

  const AI_PROJECT_TEMPLATES = [
    {
      title: 'Pengaruh Asisten AI terhadap Efektivitas Belajar Mahasiswa',
      description: 'Survei kuantitatif untuk mengukur frekuensi penggunaan, manfaat, dan etika pemanfaatan AI generatif dalam penyusunan tugas kuliah mahasiswa.',
      method: 'Survey',
      targetCount: 35,
      criteria: 'Usia 19-26 tahun, Mahasiswa S1/S2, pengguna aktif AI Tools atau EdTech'
    },
    {
      title: 'Studi Pengalaman Pembayaran Digital Pelaku UMKM Urban',
      description: 'Wawancara semi-terstruktur berdurasi 25 menit untuk menggali kendala adopsi QRIS dan pencatatan keuangan digital pada pemilik usaha kecil.',
      method: 'Interview',
      targetCount: 12,
      criteria: 'Usia 25-45 tahun, Wirausaha atau UMKM, pengguna QRIS atau Marketplace'
    },
    {
      title: 'Evaluasi Kepatuhan Penggunaan Aplikasi Kesehatan Harian',
      description: 'Kuesioner 7 menit mengenai faktor motivasi dan desain fitur pengingat pada aplikasi kesehatan serta telemedisin di kalangan pekerja muda.',
      method: 'Survey',
      targetCount: 30,
      criteria: 'Usia 22-35 tahun, Karyawan Swasta atau Peneliti, tertarik topik Kesehatan'
    }
  ];

  /* ---------------------------------------------------------
     3. INITIAL STATE
  --------------------------------------------------------- */
  function createDefaultState() {
    return {
      isAuthenticated: false,
      activePage: 'overview',
      selectedPlan: 'pro',
      pendingPlan: null,
      user: {
        name: 'Dr. Rendra Pratama',
        email: 'rendra@responly.id',
        institution: 'Pusat Studi Inovasi Digital · UGM'
      },
      projects: [
        {
          id: 'proj-101',
          title: 'Adopsi AI Assistant pada Produktivitas Mahasiswa',
          description: 'Survei kuantitatif untuk mengukur efektivitas penggunaan asisten AI generatif dalam penyusunan tugas akhir dan literatur review mahasiswa.',
          method: 'Survey',
          targetCount: 40,
          criteria: 'Usia 19-25 tahun, Mahasiswa S1/S2, Teknologi & AI',
          deadline: '2026-12-28',
          status: 'Active',
          createdAt: '2026-11-18'
        },
        {
          id: 'proj-102',
          title: 'Wawancara Pengalaman Checkout E-Commerce UMKM',
          description: 'Studi kualitatif mendalam mengenai hambatan dan preferensi pembayaran digital bagi pelaku UMKM dan pekerja urban.',
          method: 'Interview',
          targetCount: 15,
          criteria: 'Usia 24-40 tahun, Wirausaha atau Karyawan Swasta, pengguna QRIS/Marketplace',
          deadline: '2026-12-22',
          status: 'Active',
          createdAt: '2026-11-24'
        },
        {
          id: 'proj-103',
          title: 'Evaluasi Literasi Kesehatan Digital Pekerja Muda',
          description: 'Kuesioner evaluasi tingkat kepercayaan masyarakat urban terhadap layanan telemedisin dan aplikasi kesehatan.',
          method: 'Survey',
          targetCount: 25,
          criteria: 'Usia 22-35 tahun, Kesehatan, berdomisili di kota besar Indonesia',
          deadline: '2026-11-30',
          status: 'Completed',
          createdAt: '2026-11-02'
        }
      ],
      invitations: [
        { id: 'inv-1', participantId: 'p-01', projectId: 'proj-101', invitedAt: '2026-11-20', status: 'Completed', note: 'Terima kasih telah bersedia mengisi survei.' },
        { id: 'inv-2', participantId: 'p-03', projectId: 'proj-101', invitedAt: '2026-11-21', status: 'Completed', note: 'Kuesioner 10 menit.' },
        { id: 'inv-3', participantId: 'p-08', projectId: 'proj-101', invitedAt: '2026-11-25', status: 'Accepted', note: 'Link kuesioner sudah dikirim.' },
        { id: 'inv-4', participantId: 'p-10', projectId: 'proj-101', invitedAt: '2026-12-01', status: 'Invited', note: 'Mohon kesediaannya mengisi survei AI.' },
        { id: 'inv-5', participantId: 'p-02', projectId: 'proj-102', invitedAt: '2026-11-26', status: 'Completed', note: 'Wawancara Zoom 30 menit.' },
        { id: 'inv-6', participantId: 'p-04', projectId: 'proj-102', invitedAt: '2026-11-29', status: 'Accepted', note: 'Jadwal wawancara Kamis pukul 14.00 WIB.' },
        { id: 'inv-7', participantId: 'p-09', projectId: 'proj-102', invitedAt: '2026-12-02', status: 'Invited', note: 'Undangan wawancara pelaku UMKM.' },
        { id: 'inv-8', participantId: 'p-05', projectId: 'proj-103', invitedAt: '2026-11-05', status: 'Completed', note: 'Partisipasi selesai.' },
        { id: 'inv-9', participantId: 'p-12', projectId: 'proj-103', invitedAt: '2026-11-08', status: 'Completed', note: 'Partisipasi selesai.' },
        { id: 'inv-10', participantId: 'p-07', projectId: 'proj-103', invitedAt: '2026-11-10', status: 'Declined', note: 'Jadwal bentrok.' }
      ],
      activities: [
        { id: 'act-1', text: 'Mengundang Nadia Kartika ke proyek "Wawancara Pengalaman Checkout E-Commerce UMKM"', time: '2 hari lalu', icon: 'send' },
        { id: 'act-2', text: 'Bagus Setiawan diundang ke "Adopsi AI Assistant pada Produktivitas Mahasiswa"', time: '3 hari lalu', icon: 'user-plus' },
        { id: 'act-3', text: 'Bima Kusuma menerima undangan wawancara (Accepted)', time: '5 hari lalu', icon: 'check-circle-2' },
        { id: 'act-4', text: 'Proyek "Evaluasi Literasi Kesehatan Digital Pekerja Muda" ditandai Completed', time: '6 hari lalu', icon: 'folder-check' }
      ],
      aiMessages: [
        {
          id: 'ai-welcome',
          role: 'bot',
          text: 'Halo! Saya <strong>Responly AI</strong>. Saya bisa bantu mencocokkan responden dengan proyek Anda, menyusun kriteria inklusi, hingga merangkum progres pengumpulan data. Silakan ketik atau klik tombol di bawah.'
        }
      ]
    };
  }

  let state = loadState();
  let confirmCallback = null;
  let aiDraftCounter = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return { ...createDefaultState(), ...parsed };
    } catch (err) {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('localStorage save failed:', err);
    }
  }

  /* ---------------------------------------------------------
     4. UTILITIES & ICON FALLBACK
  --------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatDateID(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
      return;
    }
    // Lightweight offline SVG fallback if CDN is unreachable
    const FALLBACK_PATHS = {
      sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
      bot: '<rect width="18" height="10" x="3" y="11" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" x2="8" y1="16" y2="16"/><line x1="16" x2="16" y1="16" y2="16"/>',
      send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
      mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
      plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
      search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
      x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
      pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
      'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
      'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
      'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'
    };
    document.querySelectorAll('i[data-lucide]').forEach((el) => {
      if (el.querySelector('svg')) return;
      const name = el.getAttribute('data-lucide');
      const path = FALLBACK_PATHS[name] || '<circle cx="12" cy="12" r="8"/>';
      el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    });
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconName =
      type === 'success' ? 'check-circle-2' :
      type === 'warning' ? 'alert-triangle' :
      type === 'error' ? 'x-circle' : 'info';

    toast.innerHTML = `<i data-lucide="${iconName}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    refreshIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function logActivity(text, icon = 'activity') {
    state.activities.unshift({ id: 'act-' + Date.now(), text, time: 'Baru saja', icon });
    if (state.activities.length > 20) state.activities = state.activities.slice(0, 20);
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Active':
      case 'Accepted':
        return 'badge-blue';
      case 'Completed':
        return 'badge-success';
      case 'Invited':
      case 'Draft':
        return 'badge-warning';
      case 'Declined':
        return 'badge-danger';
      default:
        return 'badge-neutral';
    }
  }

  function getProjectCollectedCount(projectId) {
    return state.invitations.filter(
      (inv) => inv.projectId === projectId && (inv.status === 'Accepted' || inv.status === 'Completed')
    ).length;
  }

  /* ---------------------------------------------------------
     5. VIEW & PAGE ROUTING
  --------------------------------------------------------- */
  const PAGE_META = {
    'overview': { title: 'Overview', subtitle: 'Ringkasan proyek penelitian, progres kuota, dan aktivitas terbaru Anda.' },
    'my-research': { title: 'My Research', subtitle: 'Kelola proyek survei maupun wawancara beserta kriteria responden.' },
    'find-participants': { title: 'Find Participants', subtitle: 'Temukan calon responden yang paling sesuai dengan kriteria penelitian Anda.' },
    'my-participants': { title: 'My Participants', subtitle: 'Pantau dan perbarui status undangan responden pada setiap proyek.' },
    'analytics': { title: 'Analytics', subtitle: 'Visualisasi pencapaian target responden, sebaran domisili, dan penyelesaian.' },
    'settings': { title: 'Settings & Plan', subtitle: 'Atur profil peneliti, batas kuota paket, dan data simulasi.' }
  };

  function renderView() {
    document.getElementById('view-landing').classList.toggle('hidden', state.isAuthenticated);
    document.getElementById('view-auth').classList.add('hidden');
    document.getElementById('view-dashboard').classList.toggle('hidden', !state.isAuthenticated);

    if (state.isAuthenticated) {
      renderDashboardAll();
    }
    renderAIWidgetState();
    refreshIcons();
  }

  function showAuthView(mode = 'login') {
    document.getElementById('view-landing').classList.add('hidden');
    document.getElementById('view-dashboard').classList.add('hidden');
    document.getElementById('view-auth').classList.remove('hidden');
    setAuthMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshIcons();
  }

  function showLandingView() {
    document.getElementById('view-auth').classList.add('hidden');
    document.getElementById('view-dashboard').classList.add('hidden');
    document.getElementById('view-landing').classList.remove('hidden');
    refreshIcons();
  }

  function navigateDashboardPage(pageId) {
    if (!PAGE_META[pageId]) pageId = 'overview';
    state.activePage = pageId;
    saveState();

    document.querySelectorAll('.sidebar-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.page === pageId);
    });
    document.getElementById('topbar-page-title').textContent = PAGE_META[pageId].title;
    document.getElementById('topbar-page-subtitle').textContent = PAGE_META[pageId].subtitle;
    document.querySelectorAll('.dashboard-page').forEach((sec) => {
      sec.classList.toggle('hidden', sec.id !== `page-${pageId}`);
    });

    closeMobileSidebar();
    renderCurrentPageContent(pageId);
    refreshIcons();
  }

  function renderCurrentPageContent(pageId) {
    if (pageId === 'overview') renderOverviewPage();
    if (pageId === 'my-research') renderMyResearchPage();
    if (pageId === 'find-participants') renderFindParticipantsPage();
    if (pageId === 'my-participants') renderMyParticipantsPage();
    if (pageId === 'analytics') renderAnalyticsPage();
    if (pageId === 'settings') renderSettingsPage();
  }

  function renderDashboardAll() {
    renderSidebarState();
    navigateDashboardPage(state.activePage || 'overview');
  }

  function renderSidebarState() {
    const plan = PLANS[state.selectedPlan] || PLANS.free;
    const projectCount = state.projects.length;
    const participantCount = state.invitations.length;

    document.getElementById('sidebar-research-count').textContent = projectCount;
    document.getElementById('sidebar-participants-count').textContent = participantCount;
    document.getElementById('sidebar-plan-badge').textContent = `${plan.name} Plan`;
    document.getElementById('sidebar-plan-usage').textContent =
      `${projectCount} / ${plan.maxProjects} proyek · ${participantCount} / ${plan.maxParticipants} responden`;

    const pct = Math.min(100, Math.round((participantCount / plan.maxParticipants) * 100));
    document.getElementById('sidebar-plan-progress').style.width = `${Math.max(pct, 6)}%`;

    document.getElementById('sidebar-user-avatar').textContent = getInitials(state.user.name);
    document.getElementById('sidebar-user-name').textContent = state.user.name;
    document.getElementById('sidebar-user-email').textContent = state.user.email;
  }

  /* ---------------------------------------------------------
     6. AUTHENTICATION
  --------------------------------------------------------- */
  let currentAuthMode = 'login';

  function setAuthMode(mode) {
    currentAuthMode = mode;
    const isRegister = mode === 'register';

    document.getElementById('tab-login').classList.toggle('active', !isRegister);
    document.getElementById('tab-register').classList.toggle('active', isRegister);
    document.getElementById('auth-name-group').classList.toggle('hidden', !isRegister);
    document.getElementById('auth-institution-group').classList.toggle('hidden', !isRegister);

    document.getElementById('auth-title').textContent = isRegister ? 'Create your researcher account' : 'Welcome back';
    document.getElementById('auth-subtitle').textContent = isRegister
      ? 'Daftar untuk mulai membuat proyek penelitian dan mencari responden.'
      : 'Masuk ke akun peneliti Anda untuk mengelola proyek dan responden.';
    document.getElementById('auth-submit-btn').textContent = isRegister ? 'Create Account & Continue' : 'Log in to Dashboard';
    document.getElementById('auth-switch-hint').innerHTML = isRegister
      ? 'Sudah punya akun? <button type="button" class="inline-link" id="switch-to-login">Masuk di sini</button>'
      : 'Belum punya akun? <button type="button" class="inline-link" id="switch-to-register">Daftar sekarang</button>';

    clearAuthErrors();
    const switchLoginBtn = document.getElementById('switch-to-login');
    const switchRegBtn = document.getElementById('switch-to-register');
    if (switchLoginBtn) switchLoginBtn.addEventListener('click', () => setAuthMode('login'));
    if (switchRegBtn) switchRegBtn.addEventListener('click', () => setAuthMode('register'));
  }

  function clearAuthErrors() {
    ['auth-name', 'auth-email', 'auth-password'].forEach((id) => {
      document.getElementById(id).classList.remove('invalid');
      const errEl = document.getElementById(`error-${id}`);
      if (errEl) errEl.textContent = '';
    });
  }

  function handleAuthSubmit(e) {
    e.preventDefault();
    clearAuthErrors();

    const nameInput = document.getElementById('auth-name');
    const instInput = document.getElementById('auth-institution');
    const emailInput = document.getElementById('auth-email');
    const passInput = document.getElementById('auth-password');

    const nameVal = nameInput.value.trim();
    const instVal = instInput.value.trim();
    const emailVal = emailInput.value.trim();
    const passVal = passInput.value;

    let valid = true;
    if (currentAuthMode === 'register' && nameVal.length < 3) {
      nameInput.classList.add('invalid');
      document.getElementById('error-auth-name').textContent = 'Nama lengkap minimal 3 karakter.';
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      emailInput.classList.add('invalid');
      document.getElementById('error-auth-email').textContent = 'Masukkan alamat email yang valid.';
      valid = false;
    }
    if (passVal.length < 6) {
      passInput.classList.add('invalid');
      document.getElementById('error-auth-password').textContent = 'Password minimal 6 karakter.';
      valid = false;
    }
    if (!valid) return;

    if (currentAuthMode === 'register') {
      state.user = { name: nameVal, email: emailVal, institution: instVal || 'Peneliti Independen' };
      logActivity(`Akun peneliti baru "${state.user.name}" berhasil didaftarkan`, 'user-check');
      showToast(`Selamat datang di Responly, ${state.user.name}!`, 'success');
    } else {
      const derivedName = emailVal.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      if (state.user.email !== emailVal) {
        state.user = { name: derivedName || 'Peneliti Responly', email: emailVal, institution: state.user.institution || 'Universitas / Lembaga Riset' };
      }
      showToast(`Berhasil masuk sebagai ${state.user.name}.`, 'success');
    }

    if (state.pendingPlan && PLANS[state.pendingPlan]) {
      state.selectedPlan = state.pendingPlan;
      state.pendingPlan = null;
    }
    state.isAuthenticated = true;
    state.activePage = 'overview';
    saveState();
    renderView();
  }

  function handleDemoLogin() {
    state.user = {
      name: 'Dr. Rendra Pratama',
      email: 'rendra@responly.id',
      institution: 'Pusat Studi Inovasi Digital · UGM'
    };
    if (state.pendingPlan && PLANS[state.pendingPlan]) {
      state.selectedPlan = state.pendingPlan;
      state.pendingPlan = null;
    }
    state.isAuthenticated = true;
    state.activePage = 'overview';
    saveState();
    renderView();
    showToast('Masuk dengan akun demo peneliti berhasil.', 'success');
  }

  function handleLogout() {
    state.isAuthenticated = false;
    saveState();
    renderView();
    showToast('Anda telah keluar dari dashboard.', 'info');
  }

  /* ---------------------------------------------------------
     7. OVERVIEW & CHARTS
  --------------------------------------------------------- */
  function renderOverviewPage() {
    const totalProjects = state.projects.length;
    const totalParticipants = state.invitations.length;
    const activeProjects = state.projects.filter((p) => p.status === 'Active').length;
    const completedProjects = state.projects.filter((p) => p.status === 'Completed').length;
    const completedInvites = state.invitations.filter((i) => i.status === 'Completed').length;

    document.getElementById('kpi-total-projects').textContent = totalProjects;
    document.getElementById('kpi-projects-note').textContent = `${state.projects.filter((p) => p.status === 'Draft').length} draft · ${activeProjects} aktif`;
    document.getElementById('kpi-total-participants').textContent = totalParticipants;
    document.getElementById('kpi-participants-note').textContent = `${state.invitations.filter((i) => i.status === 'Accepted' || i.status === 'Completed').length} terkonfirmasi`;
    document.getElementById('kpi-active-research').textContent = activeProjects;
    document.getElementById('kpi-completed-surveys').textContent = completedInvites;
    document.getElementById('kpi-completed-note').textContent = `${completedProjects} proyek selesai · ${completedInvites} respons selesai`;

    renderGrowthSVGChart('overview-growth-chart');

    const activityEl = document.getElementById('overview-activity-list');
    if (state.activities.length === 0) {
      activityEl.innerHTML = `<p style="color:var(--slate-500);font-size:13px;">Belum ada aktivitas tercatat.</p>`;
    } else {
      activityEl.innerHTML = state.activities.slice(0, 5).map((act) => `
        <div class="activity-item">
          <div class="activity-dot"><i data-lucide="${escapeHtml(act.icon || 'activity')}"></i></div>
          <div class="activity-content">
            <p>${escapeHtml(act.text)}</p>
            <span>${escapeHtml(act.time)}</span>
          </div>
        </div>
      `).join('');
    }

    const recentWrap = document.getElementById('overview-recent-projects');
    if (state.projects.length === 0) {
      recentWrap.innerHTML = renderEmptyStateHTML(
        'folder-plus',
        'Belum ada proyek penelitian',
        'Buat proyek penelitian pertama Anda untuk mulai mengundang responden.',
        '<button type="button" class="btn btn-primary btn-sm" id="empty-overview-create-btn">Create New Research</button>'
      );
      const btn = document.getElementById('empty-overview-create-btn');
      if (btn) btn.addEventListener('click', () => openResearchModal());
      return;
    }

    const rows = state.projects.slice(0, 4).map((proj) => {
      const collected = getProjectCollectedCount(proj.id);
      const pct = proj.targetCount > 0 ? Math.min(100, Math.round((collected / proj.targetCount) * 100)) : 0;
      return `
        <tr>
          <td>
            <strong>${escapeHtml(proj.title)}</strong>
            <span style="display:block;font-size:12px;color:var(--slate-500);">${escapeHtml(proj.criteria)}</span>
          </td>
          <td><span class="badge badge-navy">${escapeHtml(proj.method)}</span></td>
          <td>
            <div style="min-width:130px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <strong>${collected} / ${proj.targetCount}</strong>
                <span>${pct}%</span>
              </div>
              <div class="mini-progress-track"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
            </div>
          </td>
          <td>${formatDateID(proj.deadline)}</td>
          <td><span class="badge ${getStatusBadgeClass(proj.status)}">${escapeHtml(proj.status)}</span></td>
        </tr>
      `;
    }).join('');

    recentWrap.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Proyek Penelitian</th>
              <th>Metode</th>
              <th>Progres Responden</th>
              <th>Deadline</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  function buildGrowthSeries() {
    const totalInvited = state.invitations.length;
    const totalCompleted = state.invitations.filter((i) => i.status === 'Completed' || i.status === 'Accepted').length;
    const ratios = [0.18, 0.34, 0.52, 0.7, 0.86, 1];
    const labels = ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4', 'Mgg 5', 'Saat Ini'];
    return labels.map((label, idx) => ({
      label,
      invited: totalInvited === 0 ? 0 : idx === 5 ? totalInvited : Math.max(1, Math.round(totalInvited * ratios[idx])),
      completed: totalCompleted === 0 ? 0 : idx === 5 ? totalCompleted : Math.max(0, Math.round(totalCompleted * ratios[idx]))
    }));
  }

  function renderGrowthSVGChart(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const data = buildGrowthSeries();
    const width = 620;
    const height = 225;
    const pad = { top: 20, right: 20, bottom: 32, left: 36 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(5, ...data.map((d) => Math.max(d.invited, d.completed)));
    const stepX = plotW / (data.length - 1);
    const getX = (i) => pad.left + i * stepX;
    const getY = (val) => pad.top + plotH - (val / maxVal) * plotH;

    const invitedPts = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.invited).toFixed(1)}`).join(' ');
    const completedPts = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.completed).toFixed(1)}`).join(' ');
    const invitedArea = `${getX(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} ${invitedPts} ${getX(data.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)}`;

    let gridLines = '';
    for (let t = 0; t <= 4; t++) {
      const y = pad.top + (plotH / 4) * t;
      const val = Math.round(maxVal - (maxVal / 4) * t);
      gridLines += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#64748b">${val}</text>
      `;
    }

    let xLabels = '';
    let dots = '';
    data.forEach((d, i) => {
      const x = getX(i);
      xLabels += `<text x="${x}" y="${height - 8}" text-anchor="middle" font-size="11" fill="#64748b">${d.label}</text>`;
      dots += `
        <circle cx="${x}" cy="${getY(d.invited)}" r="4.5" fill="#2563eb" stroke="#ffffff" stroke-width="2">
          <title>${d.label}: ${d.invited} diundang</title>
        </circle>
        <circle cx="${x}" cy="${getY(d.completed)}" r="4.5" fill="#0f172a" stroke="#ffffff" stroke-width="2">
          <title>${d.label}: ${d.completed} terkonfirmasi/selesai</title>
        </circle>
      `;
    });

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Grafik perkembangan jumlah responden">
        <defs>
          <linearGradient id="grad-${containerId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLines}
        <polygon points="${invitedArea}" fill="url(#grad-${containerId})" />
        <polyline fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${invitedPts}" />
        <polyline fill="none" stroke="#0f172a" stroke-width="2.2" stroke-dasharray="5 3" stroke-linecap="round" stroke-linejoin="round" points="${completedPts}" />
        ${xLabels}
        ${dots}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-dot" style="background:#2563eb;"></span> Total Diundang (${data[data.length - 1].invited})</span>
        <span class="legend-item"><span class="legend-dot" style="background:#0f172a;"></span> Accepted &amp; Completed (${data[data.length - 1].completed})</span>
      </div>
    `;
  }

  /* ---------------------------------------------------------
     8. MY RESEARCH PAGE
  --------------------------------------------------------- */
  function renderMyResearchPage() {
    const query = (document.getElementById('research-search-input').value || '').toLowerCase().trim();
    const statusFilter = document.getElementById('research-status-filter').value;
    const methodFilter = document.getElementById('research-method-filter').value;

    const filtered = state.projects.filter((p) => {
      const matchQuery = !query ||
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.criteria.toLowerCase().includes(query);
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchMethod = methodFilter === 'all' || p.method === methodFilter;
      return matchQuery && matchStatus && matchMethod;
    });

    const container = document.getElementById('research-list-container');

    if (state.projects.length === 0) {
      container.className = '';
      container.innerHTML = renderEmptyStateHTML(
        'folder-kanban',
        'Belum ada proyek penelitian',
        'Mulai dengan membuat proyek survei atau wawancara untuk menentukan target dan kriteria responden.',
        '<button type="button" class="btn btn-primary" id="empty-create-research-btn"><i data-lucide="plus"></i><span>Create New Research</span></button>'
      );
      document.getElementById('empty-create-research-btn').addEventListener('click', () => openResearchModal());
      return;
    }

    if (filtered.length === 0) {
      container.className = '';
      container.innerHTML = renderEmptyStateHTML(
        'search-x',
        'Proyek tidak ditemukan',
        'Tidak ada proyek penelitian yang cocok dengan pencarian atau filter status Anda.',
        '<button type="button" class="btn btn-outline" id="reset-research-filter-btn">Reset Filter</button>'
      );
      document.getElementById('reset-research-filter-btn').addEventListener('click', () => {
        document.getElementById('research-search-input').value = '';
        document.getElementById('research-status-filter').value = 'all';
        document.getElementById('research-method-filter').value = 'all';
        renderMyResearchPage();
      });
      return;
    }

    container.className = 'research-grid';
    container.innerHTML = filtered.map((proj) => {
      const collected = getProjectCollectedCount(proj.id);
      const invitedTotal = state.invitations.filter((i) => i.projectId === proj.id).length;
      const pct = proj.targetCount > 0 ? Math.min(100, Math.round((collected / proj.targetCount) * 100)) : 0;

      return `
        <article class="research-card">
          <div class="research-card-top">
            <div class="research-badges">
              <span class="badge ${getStatusBadgeClass(proj.status)}">${escapeHtml(proj.status)}</span>
              <span class="badge badge-navy">${escapeHtml(proj.method)}</span>
            </div>
            <div class="card-actions">
              <button type="button" class="icon-btn" title="Edit Proyek" data-edit-project="${proj.id}">
                <i data-lucide="pencil"></i>
              </button>
              <button type="button" class="icon-btn" title="Hapus Proyek" data-delete-project="${proj.id}">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>

          <div>
            <h4>${escapeHtml(proj.title)}</h4>
            <p class="research-desc">${escapeHtml(proj.description)}</p>
          </div>

          <div class="research-criteria-box">
            <strong>Kriteria:</strong> ${escapeHtml(proj.criteria)}
          </div>

          <div class="research-progress-wrap">
            <div class="research-progress-meta">
              <span>Progres: <strong>${collected} / ${proj.targetCount}</strong> responden (${invitedTotal} diundang)</span>
              <strong>${pct}%</strong>
            </div>
            <div class="mini-progress-track">
              <div class="mini-progress-fill" style="width: ${pct}%;"></div>
            </div>
          </div>

          <div class="research-card-footer">
            <span class="research-deadline">
              <i data-lucide="calendar"></i>
              <span>Deadline: ${formatDateID(proj.deadline)}</span>
            </span>
            <button type="button" class="btn btn-soft-blue btn-sm" data-find-for-project="${proj.id}">
              <i data-lucide="user-plus"></i>
              <span>Cari Responden</span>
            </button>
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('[data-edit-project]').forEach((btn) => {
      btn.addEventListener('click', () => openResearchModal(btn.dataset.editProject));
    });
    container.querySelectorAll('[data-delete-project]').forEach((btn) => {
      btn.addEventListener('click', () => confirmDeleteProject(btn.dataset.deleteProject));
    });
    container.querySelectorAll('[data-find-for-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateDashboardPage('find-participants');
        const sel = document.getElementById('invite-target-project');
        if (sel) sel.value = btn.dataset.findForProject;
        renderFindParticipantsPage();
      });
    });
  }

  function openResearchModal(projectId = null, prefill = null) {
    const isEdit = Boolean(projectId);
    const plan = PLANS[state.selectedPlan] || PLANS.free;

    if (!isEdit && state.projects.length >= plan.maxProjects) {
      showToast(
        `Batas paket ${plan.name} tercapai (maks. ${plan.maxProjects} proyek). Upgrade paket di Settings untuk menambah proyek.`,
        'warning'
      );
      navigateDashboardPage('settings');
      return;
    }

    const form = document.getElementById('research-form');
    form.reset();

    if (isEdit) {
      const proj = state.projects.find((p) => p.id === projectId);
      if (!proj) return;
      document.getElementById('research-modal-title').textContent = 'Edit Research Project';
      document.getElementById('research-save-btn').textContent = 'Perbarui Proyek';
      document.getElementById('research-id').value = proj.id;
      document.getElementById('research-title').value = proj.title;
      document.getElementById('research-description').value = proj.description;
      document.getElementById('research-method').value = proj.method;
      document.getElementById('research-target').value = proj.targetCount;
      document.getElementById('research-criteria').value = proj.criteria;
      document.getElementById('research-deadline').value = proj.deadline;
      document.getElementById('research-status').value = proj.status;
    } else {
      document.getElementById('research-modal-title').textContent = 'Create New Research';
      document.getElementById('research-save-btn').textContent = 'Simpan Proyek';
      document.getElementById('research-id').value = '';
      const d = new Date();
      d.setDate(d.getDate() + 14);
      document.getElementById('research-deadline').value = d.toISOString().slice(0, 10);
      document.getElementById('research-status').value = 'Active';

      if (prefill) {
        document.getElementById('research-title').value = prefill.title || '';
        document.getElementById('research-description').value = prefill.description || '';
        document.getElementById('research-method').value = prefill.method || 'Survey';
        document.getElementById('research-target').value = prefill.targetCount || 30;
        document.getElementById('research-criteria').value = prefill.criteria || '';
      }
    }

    openModal('research-modal');
    refreshIcons();
  }

  function handleResearchFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('research-id').value.trim();
    const title = document.getElementById('research-title').value.trim();
    const description = document.getElementById('research-description').value.trim();
    const method = document.getElementById('research-method').value;
    const targetCount = parseInt(document.getElementById('research-target').value, 10);
    const criteria = document.getElementById('research-criteria').value.trim();
    const deadline = document.getElementById('research-deadline').value;
    const status = document.getElementById('research-status').value;

    if (!title || !description || !criteria || !deadline || Number.isNaN(targetCount) || targetCount < 1) {
      showToast('Lengkapi semua kolom proyek dengan benar.', 'error');
      return;
    }

    if (id) {
      const idx = state.projects.findIndex((p) => p.id === id);
      if (idx !== -1) {
        state.projects[idx] = {
          ...state.projects[idx],
          title,
          description,
          method,
          targetCount,
          criteria,
          deadline,
          status
        };
        logActivity(`Memperbarui proyek "${title}"`, 'pencil');
        showToast('Proyek penelitian berhasil diperbarui.', 'success');
      }
    } else {
      const newProj = {
        id: 'proj-' + Date.now(),
        title,
        description,
        method,
        targetCount,
        criteria,
        deadline,
        status,
        createdAt: todayISO()
      };
      state.projects.unshift(newProj);
      logActivity(`Membuat proyek penelitian baru "${title}" (${method})`, 'folder-plus');
      showToast('Proyek penelitian baru berhasil dibuat.', 'success');
    }

    saveState();
    closeModal('research-modal');
    renderSidebarState();
    renderCurrentPageContent(state.activePage);
    refreshIcons();
  }

  function confirmDeleteProject(projectId) {
    const proj = state.projects.find((p) => p.id === projectId);
    if (!proj) return;

    openConfirmModal(
      'Hapus Proyek Penelitian',
      `Apakah Anda yakin ingin menghapus proyek "${proj.title}"? Seluruh data undangan responden untuk proyek ini juga akan dihapus.`,
      () => {
        state.projects = state.projects.filter((p) => p.id !== projectId);
        state.invitations = state.invitations.filter((inv) => inv.projectId !== projectId);
        logActivity(`Menghapus proyek "${proj.title}"`, 'trash-2');
        saveState();
        renderSidebarState();
        renderCurrentPageContent(state.activePage);
        refreshIcons();
        showToast('Proyek penelitian telah dihapus.', 'info');
      }
    );
  }

  /* ---------------------------------------------------------
     9. FIND PARTICIPANTS PAGE
  --------------------------------------------------------- */
  let filtersPopulated = false;

  function populateParticipantFilterDropdowns() {
    if (filtersPopulated) return;
    filtersPopulated = true;

    const domiciles = [...new Set(DUMMY_PARTICIPANTS.map((p) => p.domicile))].sort();
    const occupations = [...new Set(DUMMY_PARTICIPANTS.map((p) => p.occupation))].sort();
    const interests = [...new Set(DUMMY_PARTICIPANTS.map((p) => p.interest))].sort();

    domiciles.forEach((d) => {
      document.getElementById('filter-domicile').insertAdjacentHTML('beforeend', `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`);
    });
    occupations.forEach((o) => {
      document.getElementById('filter-occupation').insertAdjacentHTML('beforeend', `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`);
    });
    interests.forEach((i) => {
      document.getElementById('filter-interest').insertAdjacentHTML('beforeend', `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`);
    });
  }

  function syncInviteTargetProjectSelect() {
    const sel = document.getElementById('invite-target-project');
    const prevVal = sel.value;

    if (state.projects.length === 0) {
      sel.innerHTML = `<option value="">-- Belum ada proyek --</option>`;
      return;
    }

    sel.innerHTML = state.projects.map((p) =>
      `<option value="${p.id}">${escapeHtml(p.title)} (${escapeHtml(p.status)})</option>`
    ).join('');

    if (prevVal && state.projects.some((p) => p.id === prevVal)) {
      sel.value = prevVal;
    } else {
      const firstActive = state.projects.find((p) => p.status === 'Active');
      if (firstActive) sel.value = firstActive.id;
    }
  }

  function matchAgeRange(age, range) {
    if (range === 'all') return true;
    if (range === '18-22') return age >= 18 && age <= 22;
    if (range === '23-27') return age >= 23 && age <= 27;
    if (range === '28-35') return age >= 28 && age <= 35;
    if (range === '36+') return age >= 36;
    return true;
  }

  function renderFindParticipantsPage() {
    populateParticipantFilterDropdowns();
    syncInviteTargetProjectSelect();

    const query = (document.getElementById('participant-search-input').value || '').toLowerCase().trim();
    const ageFilter = document.getElementById('filter-age').value;
    const genderFilter = document.getElementById('filter-gender').value;
    const domFilter = document.getElementById('filter-domicile').value;
    const occFilter = document.getElementById('filter-occupation').value;
    const intFilter = document.getElementById('filter-interest').value;
    const selectedProjectId = document.getElementById('invite-target-project').value;

    const filtered = DUMMY_PARTICIPANTS.filter((p) => {
      const matchQuery = !query ||
        p.name.toLowerCase().includes(query) ||
        p.domicile.toLowerCase().includes(query) ||
        p.occupation.toLowerCase().includes(query) ||
        p.interest.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query));
      return (
        matchQuery &&
        matchAgeRange(p.age, ageFilter) &&
        (genderFilter === 'all' || p.gender === genderFilter) &&
        (domFilter === 'all' || p.domicile === domFilter) &&
        (occFilter === 'all' || p.occupation === occFilter) &&
        (intFilter === 'all' || p.interest === intFilter)
      );
    });

    document.getElementById('participant-results-count').textContent =
      `Menampilkan ${filtered.length} dari ${DUMMY_PARTICIPANTS.length} calon responden`;

    const grid = document.getElementById('participants-cards-grid');

    if (filtered.length === 0) {
      grid.className = '';
      grid.innerHTML = renderEmptyStateHTML(
        'users',
        'Tidak ada responden yang cocok',
        'Coba ubah atau reset kombinasi filter usia, domisili, atau kategori minat.',
        '<button type="button" class="btn btn-outline" id="empty-reset-participant-btn">Reset Semua Filter</button>'
      );
      document.getElementById('empty-reset-participant-btn').addEventListener('click', resetParticipantFilters);
      return;
    }

    grid.className = 'participants-grid';
    grid.innerHTML = filtered.map((p) => {
      const existingInv = selectedProjectId
        ? state.invitations.find((i) => i.participantId === p.id && i.projectId === selectedProjectId)
        : null;

      const statusBadge = existingInv
        ? `<span class="badge ${getStatusBadgeClass(existingInv.status)}">${escapeHtml(existingInv.status)}</span>`
        : `<span class="badge badge-soft-blue">${escapeHtml(p.responseRate)} match</span>`;

      const inviteBtnHTML = existingInv
        ? `<button type="button" class="btn btn-soft-blue btn-sm" data-invite-participant="${p.id}">
             <i data-lucide="check"></i><span>${escapeHtml(existingInv.status)}</span>
           </button>`
        : `<button type="button" class="btn btn-primary btn-sm" data-invite-participant="${p.id}">
             <i data-lucide="send"></i><span>Invite</span>
           </button>`;

      return `
        <article class="participant-card">
          <div>
            <div class="participant-head" style="margin-bottom:14px;">
              <div class="participant-avatar">${getInitials(p.name)}</div>
              <div class="participant-title">
                <h4>${escapeHtml(p.name)}</h4>
                <span>${p.age} tahun · ${escapeHtml(p.gender)}</span>
              </div>
              ${statusBadge}
            </div>

            <div class="participant-meta-list" style="margin-bottom:12px;">
              <div class="participant-meta-row"><i data-lucide="map-pin"></i><span>${escapeHtml(p.domicile)}</span></div>
              <div class="participant-meta-row"><i data-lucide="briefcase"></i><span>${escapeHtml(p.occupation)}</span></div>
              <div class="participant-meta-row"><i data-lucide="tag"></i><span>${escapeHtml(p.interest)}</span></div>
            </div>

            <div class="participant-tags">
              ${p.tags.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>

          <div class="participant-actions">
            <button type="button" class="btn btn-outline btn-sm" data-view-profile="${p.id}">
              <i data-lucide="eye"></i><span>View Profile</span>
            </button>
            ${inviteBtnHTML}
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-view-profile]').forEach((btn) => {
      btn.addEventListener('click', () => openParticipantProfileModal(btn.dataset.viewProfile));
    });
    grid.querySelectorAll('[data-invite-participant]').forEach((btn) => {
      btn.addEventListener('click', () => openInviteModal(btn.dataset.inviteParticipant));
    });
  }

  function resetParticipantFilters() {
    document.getElementById('participant-search-input').value = '';
    document.getElementById('filter-age').value = 'all';
    document.getElementById('filter-gender').value = 'all';
    document.getElementById('filter-domicile').value = 'all';
    document.getElementById('filter-occupation').value = 'all';
    document.getElementById('filter-interest').value = 'all';
    renderFindParticipantsPage();
  }

  function openParticipantProfileModal(participantId) {
    const p = DUMMY_PARTICIPANTS.find((item) => item.id === participantId);
    if (!p) return;

    const invitedProjects = state.invitations
      .filter((inv) => inv.participantId === p.id)
      .map((inv) => {
        const proj = state.projects.find((pr) => pr.id === inv.projectId);
        return proj ? `${proj.title} (${inv.status})` : null;
      })
      .filter(Boolean);

    const body = document.getElementById('participant-profile-body');
    body.innerHTML = `
      <div class="profile-detail-header">
        <div class="participant-avatar" style="width:52px;height:52px;font-size:16px;">${getInitials(p.name)}</div>
        <div>
          <h3 style="font-size:17px;">${escapeHtml(p.name)}</h3>
          <p style="font-size:13px;color:var(--slate-500);">${p.age} tahun · ${escapeHtml(p.gender)} · ${escapeHtml(p.domicile)}</p>
        </div>
      </div>

      <p style="font-size:13.5px;color:var(--slate-700);line-height:1.6;">${escapeHtml(p.bio)}</p>

      <div class="profile-detail-grid">
        <div class="profile-detail-item"><span>Pekerjaan / Pendidikan</span><strong>${escapeHtml(p.occupation)}</strong></div>
        <div class="profile-detail-item"><span>Kategori Minat</span><strong>${escapeHtml(p.interest)}</strong></div>
        <div class="profile-detail-item"><span>Metode Tersedia</span><strong>${escapeHtml(p.methods.join(' & '))}</strong></div>
        <div class="profile-detail-item"><span>Tingkat Respons</span><strong>${escapeHtml(p.responseRate)}</strong></div>
        <div class="profile-detail-item" style="grid-column:span 2;"><span>Ketersediaan Waktu</span><strong>${escapeHtml(p.availability)}</strong></div>
      </div>

      <div>
        <span style="display:block;font-size:12px;font-weight:600;color:var(--slate-500);margin-bottom:6px;">Topik &amp; Keahlian</span>
        <div class="participant-tags">${p.tags.map((t) => `<span class="tag-chip blue">${escapeHtml(t)}</span>`).join('')}</div>
      </div>

      ${invitedProjects.length ? `
        <div style="background:var(--bg-soft-blue);border:1px solid var(--blue-100);padding:10px 12px;border-radius:8px;font-size:12.5px;color:var(--blue-700);">
          <strong>Riwayat Undangan Anda:</strong> ${escapeHtml(invitedProjects.join(', '))}
        </div>
      ` : ''}

      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-close-modal="participant-profile-modal">Tutup</button>
        <button type="button" class="btn btn-primary" id="profile-modal-invite-btn">
          <i data-lucide="send"></i><span>Undang ke Proyek</span>
        </button>
      </div>
    `;

    body.querySelector('[data-close-modal]').addEventListener('click', () => closeModal('participant-profile-modal'));
    document.getElementById('profile-modal-invite-btn').addEventListener('click', () => {
      closeModal('participant-profile-modal');
      openInviteModal(p.id);
    });

    openModal('participant-profile-modal');
    refreshIcons();
  }

  function openInviteModal(participantId, preferredProjectId = null) {
    if (state.projects.length === 0) {
      showToast('Buat minimal 1 proyek penelitian terlebih dahulu sebelum mengundang responden.', 'warning');
      openResearchModal();
      return;
    }

    const plan = PLANS[state.selectedPlan] || PLANS.free;
    if (state.invitations.length >= plan.maxParticipants) {
      showToast(
        `Batas responden paket ${plan.name} tercapai (maks. ${plan.maxParticipants} responden). Upgrade paket untuk mengundang lebih banyak.`,
        'warning'
      );
      navigateDashboardPage('settings');
      return;
    }

    const p = DUMMY_PARTICIPANTS.find((item) => item.id === participantId);
    if (!p) return;

    document.getElementById('invite-participant-id').value = p.id;
    document.getElementById('invite-note').value = '';
    document.getElementById('invite-recipient-preview').innerHTML = `
      <div class="participant-avatar">${getInitials(p.name)}</div>
      <div>
        <strong style="display:block;font-size:14px;">${escapeHtml(p.name)}</strong>
        <span style="font-size:12px;color:var(--slate-600);">${escapeHtml(p.occupation)} · ${escapeHtml(p.domicile)} · ${escapeHtml(p.interest)}</span>
      </div>
    `;

    const projectSelect = document.getElementById('invite-project-select');
    const preselected = preferredProjectId || document.getElementById('invite-target-project').value;
    projectSelect.innerHTML = state.projects.map((proj) => {
      const already = state.invitations.some((i) => i.participantId === p.id && i.projectId === proj.id);
      return `<option value="${proj.id}">${escapeHtml(proj.title)}${already ? ' (Sudah Diundang)' : ''}</option>`;
    }).join('');

    if (preselected && state.projects.some((proj) => proj.id === preselected)) {
      projectSelect.value = preselected;
    }

    openModal('invite-modal');
  }

  function inviteParticipantDirect(participantId, projectId, note = 'Undangan partisipasi penelitian via Responly AI') {
    const participant = DUMMY_PARTICIPANTS.find((p) => p.id === participantId);
    const project = state.projects.find((pr) => pr.id === projectId);
    if (!participant || !project) return false;

    const duplicate = state.invitations.find(
      (i) => i.participantId === participantId && i.projectId === projectId
    );
    if (duplicate) {
      showToast(`${participant.name} sudah berstatus ${duplicate.status} pada proyek "${project.title}".`, 'warning');
      return false;
    }

    const plan = PLANS[state.selectedPlan] || PLANS.free;
    if (state.invitations.length >= plan.maxParticipants) {
      showToast(`Kuota responden paket ${plan.name} tercapai (${plan.maxParticipants}).`, 'warning');
      return false;
    }

    state.invitations.unshift({
      id: 'inv-' + Date.now(),
      participantId,
      projectId,
      invitedAt: todayISO(),
      status: 'Invited',
      note
    });
    logActivity(`Mengundang ${participant.name} ke proyek "${project.title}"`, 'send');
    saveState();

    if (state.isAuthenticated) {
      renderSidebarState();
      renderCurrentPageContent(state.activePage);
    }
    refreshIcons();
    showToast(`Undangan terkirim ke ${participant.name} (Invited).`, 'success');
    return true;
  }

  function handleInviteSubmit(e) {
    e.preventDefault();
    const participantId = document.getElementById('invite-participant-id').value;
    const projectId = document.getElementById('invite-project-select').value;
    const note = document.getElementById('invite-note').value.trim();

    inviteParticipantDirect(participantId, projectId, note || 'Undangan partisipasi penelitian');
    closeModal('invite-modal');
  }

  /* ---------------------------------------------------------
     10. MY PARTICIPANTS PAGE
  --------------------------------------------------------- */
  function renderMyParticipantsPage() {
    const query = (document.getElementById('my-participants-search').value || '').toLowerCase().trim();
    const statusFilter = document.getElementById('my-participants-status-filter').value;
    const projFilterSelect = document.getElementById('my-participants-project-filter');
    const currentVal = projFilterSelect.value;

    projFilterSelect.innerHTML = `<option value="all">Semua Proyek</option>` +
      state.projects.map((p) => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join('');
    if (currentVal && (currentVal === 'all' || state.projects.some((p) => p.id === currentVal))) {
      projFilterSelect.value = currentVal;
    }

    const enriched = state.invitations.map((inv) => {
      const participant = DUMMY_PARTICIPANTS.find((p) => p.id === inv.participantId);
      const project = state.projects.find((pr) => pr.id === inv.projectId);
      return { inv, participant, project };
    }).filter((row) => row.participant && row.project);

    const filtered = enriched.filter(({ inv, participant, project }) => {
      const matchQuery = !query ||
        participant.name.toLowerCase().includes(query) ||
        project.title.toLowerCase().includes(query) ||
        participant.domicile.toLowerCase().includes(query);
      const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
      const matchProject = projFilterSelect.value === 'all' || inv.projectId === projFilterSelect.value;
      return matchQuery && matchStatus && matchProject;
    });

    const wrap = document.getElementById('my-participants-table-wrap');

    if (enriched.length === 0) {
      wrap.innerHTML = `<div style="padding:20px;">${renderEmptyStateHTML(
        'users',
        'Belum ada responden yang diundang',
        'Temukan calon responden di halaman Find Participants lalu kirim undangan ke proyek Anda.',
        '<button type="button" class="btn btn-primary btn-sm" id="empty-goto-find-btn">Find Participants</button>'
      )}</div>`;
      document.getElementById('empty-goto-find-btn').addEventListener('click', () => navigateDashboardPage('find-participants'));
      return;
    }

    if (filtered.length === 0) {
      wrap.innerHTML = `<div style="padding:20px;">${renderEmptyStateHTML(
        'filter-x',
        'Data partisipasi tidak ditemukan',
        'Tidak ada responden yang cocok dengan kata kunci atau filter status yang dipilih.',
        '<button type="button" class="btn btn-outline btn-sm" id="empty-reset-mypart-btn">Reset Filter</button>'
      )}</div>`;
      document.getElementById('empty-reset-mypart-btn').addEventListener('click', () => {
        document.getElementById('my-participants-search').value = '';
        document.getElementById('my-participants-status-filter').value = 'all';
        document.getElementById('my-participants-project-filter').value = 'all';
        renderMyParticipantsPage();
      });
      return;
    }

    const rowsHTML = filtered.map(({ inv, participant, project }) => `
      <tr>
        <td>
          <div class="table-user-cell">
            <div class="mini-avatar">${getInitials(participant.name)}</div>
            <div>
              <strong>${escapeHtml(participant.name)}</strong>
              <span>${escapeHtml(participant.occupation)} · ${escapeHtml(participant.domicile)}</span>
            </div>
          </div>
        </td>
        <td>
          <strong style="display:block;font-size:13px;">${escapeHtml(project.title)}</strong>
          <span style="font-size:11.5px;color:var(--slate-500);">${escapeHtml(project.method)}</span>
        </td>
        <td>${formatDateID(inv.invitedAt)}</td>
        <td><span class="badge ${getStatusBadgeClass(inv.status)}">${escapeHtml(inv.status)}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <select class="status-select" data-change-inv-status="${inv.id}" aria-label="Ubah status partisipasi">
              <option value="Invited" ${inv.status === 'Invited' ? 'selected' : ''}>Invited</option>
              <option value="Accepted" ${inv.status === 'Accepted' ? 'selected' : ''}>Accepted</option>
              <option value="Completed" ${inv.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Declined" ${inv.status === 'Declined' ? 'selected' : ''}>Declined</option>
            </select>
            <button type="button" class="icon-btn" title="Lihat Profil" data-view-inv-profile="${participant.id}">
              <i data-lucide="eye"></i>
            </button>
            <button type="button" class="icon-btn" title="Hapus Undangan" data-remove-inv="${inv.id}">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama Responden</th>
              <th>Proyek Penelitian</th>
              <th>Tanggal Undangan</th>
              <th>Status Partisipasi</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rowsHTML}</tbody>
        </table>
      </div>
    `;

    wrap.querySelectorAll('[data-change-inv-status]').forEach((sel) => {
      sel.addEventListener('change', (e) => updateInvitationStatus(sel.dataset.changeInvStatus, e.target.value));
    });
    wrap.querySelectorAll('[data-view-inv-profile]').forEach((btn) => {
      btn.addEventListener('click', () => openParticipantProfileModal(btn.dataset.viewInvProfile));
    });
    wrap.querySelectorAll('[data-remove-inv]').forEach((btn) => {
      btn.addEventListener('click', () => confirmRemoveInvitation(btn.dataset.removeInv));
    });
  }

  function updateInvitationStatus(invId, newStatus) {
    const inv = state.invitations.find((i) => i.id === invId);
    if (!inv) return;
    const participant = DUMMY_PARTICIPANTS.find((p) => p.id === inv.participantId);
    const project = state.projects.find((pr) => pr.id === inv.projectId);

    inv.status = newStatus;
    logActivity(
      `Status ${participant ? participant.name : 'Responden'} pada "${project ? project.title : 'Proyek'}" diubah menjadi ${newStatus}`,
      'refresh-cw'
    );
    saveState();
    renderMyParticipantsPage();
    renderSidebarState();
    refreshIcons();
    showToast(`Status partisipasi diperbarui menjadi ${newStatus}.`, 'success');
  }

  function confirmRemoveInvitation(invId) {
    const inv = state.invitations.find((i) => i.id === invId);
    if (!inv) return;
    const participant = DUMMY_PARTICIPANTS.find((p) => p.id === inv.participantId);

    openConfirmModal(
      'Hapus Undangan Responden',
      `Hapus data partisipasi "${participant ? participant.name : 'responden ini'}" dari proyek terkait?`,
      () => {
        state.invitations = state.invitations.filter((i) => i.id !== invId);
        logActivity(`Menghapus undangan responden ${participant ? participant.name : ''}`, 'user-minus');
        saveState();
        renderSidebarState();
        renderMyParticipantsPage();
        refreshIcons();
        showToast('Data undangan responden telah dihapus.', 'info');
      }
    );
  }

  /* ---------------------------------------------------------
     11. ANALYTICS PAGE
  --------------------------------------------------------- */
  function renderAnalyticsPage() {
    const totalTarget = state.projects.reduce((acc, p) => acc + (Number(p.targetCount) || 0), 0);
    const collected = state.invitations.filter((i) => i.status === 'Accepted' || i.status === 'Completed').length;
    const completed = state.invitations.filter((i) => i.status === 'Completed').length;
    const totalInvites = state.invitations.length;

    const achievementPct = totalTarget > 0 ? Math.min(100, Math.round((collected / totalTarget) * 100)) : 0;
    const completionRate = totalInvites > 0 ? Math.round((completed / totalInvites) * 100) : 0;

    document.getElementById('an-collected-count').textContent = collected;
    document.getElementById('an-target-count').textContent = totalTarget;
    document.getElementById('an-achievement-pct').textContent = `${achievementPct}%`;
    document.getElementById('an-achievement-bar').style.width = `${achievementPct}%`;
    document.getElementById('an-completion-rate').textContent = `${completionRate}%`;
    document.getElementById('an-completion-detail').textContent = `${completed} selesai dari ${totalInvites} undangan`;

    renderGrowthSVGChart('analytics-trend-chart');

    const activePool = state.invitations
      .map((inv) => DUMMY_PARTICIPANTS.find((p) => p.id === inv.participantId))
      .filter(Boolean);

    renderBreakdownList('analytics-domicile-chart', activePool, 'domicile', 'Belum ada data domisili responden.');
    renderBreakdownList('analytics-category-chart', activePool, 'interest', 'Belum ada data kategori responden.', 'navy');

    const statsWrap = document.getElementById('analytics-completion-stats');
    const invitedOnly = state.invitations.filter((i) => i.status === 'Invited').length;
    const acceptedOnly = state.invitations.filter((i) => i.status === 'Accepted').length;
    const declinedOnly = state.invitations.filter((i) => i.status === 'Declined').length;

    const projectBars = state.projects.length === 0
      ? '<p style="font-size:13px;color:var(--slate-500);">Belum ada proyek penelitian untuk dianalisis.</p>'
      : state.projects.map((p) => {
          const pCollected = getProjectCollectedCount(p.id);
          const pPct = p.targetCount > 0 ? Math.min(100, Math.round((pCollected / p.targetCount) * 100)) : 0;
          return `
            <div class="breakdown-row">
              <div class="breakdown-label">
                <strong>${escapeHtml(p.title)} <span class="badge ${getStatusBadgeClass(p.status)}" style="margin-left:6px;">${escapeHtml(p.status)}</span></strong>
                <span>${pCollected} / ${p.targetCount} responden (${pPct}%)</span>
              </div>
              <div class="breakdown-bar-track">
                <div class="breakdown-bar-fill" style="width:${pPct}%"></div>
              </div>
            </div>
          `;
        }).join('');

    statsWrap.innerHTML = `
      <div class="completion-stats-grid">
        <div class="stat-pill-box"><span>Invited (Menunggu)</span><strong>${invitedOnly}</strong></div>
        <div class="stat-pill-box"><span>Accepted (Siap/Proses)</span><strong>${acceptedOnly}</strong></div>
        <div class="stat-pill-box"><span>Completed (Selesai)</span><strong style="color:var(--green-600);">${completed}</strong></div>
        <div class="stat-pill-box"><span>Declined (Ditolak)</span><strong style="color:var(--red-600);">${declinedOnly}</strong></div>
      </div>
      <div class="breakdown-list">${projectBars}</div>
    `;
  }

  function renderBreakdownList(containerId, items, field, emptyText, variantClass = '') {
    const container = document.getElementById(containerId);
    if (!items.length) {
      container.innerHTML = `<p style="font-size:13px;color:var(--slate-500);">${escapeHtml(emptyText)}</p>`;
      return;
    }

    const counts = {};
    items.forEach((item) => {
      const key = item[field] || 'Lainnya';
      counts[key] = (counts[key] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = items.length;

    container.innerHTML = sorted.map(([label, count]) => {
      const pct = Math.round((count / total) * 100);
      return `
        <div class="breakdown-row">
          <div class="breakdown-label">
            <strong>${escapeHtml(label)}</strong>
            <span>${count} responden (${pct}%)</span>
          </div>
          <div class="breakdown-bar-track">
            <div class="breakdown-bar-fill ${variantClass}" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ---------------------------------------------------------
     12. SETTINGS & PRICING SIMULATION
  --------------------------------------------------------- */
  function renderSettingsPage() {
    document.getElementById('settings-name').value = state.user.name || '';
    document.getElementById('settings-email').value = state.user.email || '';
    document.getElementById('settings-institution').value = state.user.institution || '';

    const plan = PLANS[state.selectedPlan] || PLANS.free;
    document.getElementById('settings-active-plan-badge').textContent = `${plan.name} (${plan.priceLabel}${plan.period})`;

    const projCount = state.projects.length;
    const partCount = state.invitations.length;
    const projPct = Math.min(100, Math.round((projCount / plan.maxProjects) * 100));
    const partPct = Math.min(100, Math.round((partCount / plan.maxParticipants) * 100));

    document.getElementById('settings-quota-overview').innerHTML = `
      <div class="breakdown-row">
        <div class="breakdown-label">
          <strong>Kuota Proyek Penelitian</strong>
          <span>${projCount} / ${plan.maxProjects} proyek</span>
        </div>
        <div class="breakdown-bar-track"><div class="breakdown-bar-fill" style="width:${projPct}%"></div></div>
      </div>
      <div class="breakdown-row">
        <div class="breakdown-label">
          <strong>Kuota Responden</strong>
          <span>${partCount} / ${plan.maxParticipants} responden</span>
        </div>
        <div class="breakdown-bar-track"><div class="breakdown-bar-fill navy" style="width:${partPct}%"></div></div>
      </div>
    `;

    const grid = document.getElementById('dashboard-pricing-grid');
    grid.innerHTML = Object.values(PLANS).map((pl) => {
      const isActive = pl.id === state.selectedPlan;
      return `
        <div class="pricing-card ${isActive ? 'featured' : ''}">
          ${isActive ? '<div class="popular-pill">Current Plan</div>' : ''}
          <div class="pricing-top">
            <span class="plan-name">${escapeHtml(pl.name)}</span>
            <p class="plan-tagline">${escapeHtml(pl.tagline)}</p>
            <div class="plan-price"><strong>${escapeHtml(pl.priceLabel)}</strong><span>${escapeHtml(pl.period)}</span></div>
          </div>
          <ul class="plan-features">
            ${pl.features.map((f) => `<li><i data-lucide="check"></i> ${escapeHtml(f)}</li>`).join('')}
          </ul>
          <button type="button" class="btn ${isActive ? 'btn-soft-blue' : 'btn-primary'} btn-full" data-dash-choose-plan="${pl.id}" ${isActive ? 'disabled' : ''}>
            ${isActive ? 'Paket Aktif Saat Ini' : 'Choose Plan'}
          </button>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-dash-choose-plan]').forEach((btn) => {
      btn.addEventListener('click', () => openPlanSimulationModal(btn.dataset.dashChoosePlan));
    });
  }

  function openPlanSimulationModal(planId) {
    const plan = PLANS[planId];
    if (!plan) return;

    const isPaid = plan.id !== 'free';
    const body = document.getElementById('plan-modal-body');

    function renderBiodataStep() {
      body.innerHTML = `
        <div style="background:var(--bg-soft-blue);border:1px solid var(--blue-100);border-radius:12px;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:17px;color:var(--navy-900);">Paket ${escapeHtml(plan.name)}</strong>
            <span class="badge badge-blue">${escapeHtml(plan.priceLabel)}${escapeHtml(plan.period)}</span>
          </div>
          <p style="font-size:13px;color:var(--slate-600);margin-bottom:0;">${escapeHtml(plan.tagline)}</p>
        </div>
        <form id="plan-biodata-form" style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--navy-900);margin-bottom:4px;">Nama Lengkap *</label>
            <input type="text" id="buyer-name" required placeholder="Contoh: Aulia Nirmala" style="width:100%;padding:9px 12px;border:1px solid var(--slate-200);border-radius:8px;font-size:13.5px;" />
          </div>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--navy-900);margin-bottom:4px;">Email *</label>
            <input type="email" id="buyer-email" required placeholder="nama@email.com" style="width:100%;padding:9px 12px;border:1px solid var(--slate-200);border-radius:8px;font-size:13.5px;" />
          </div>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--navy-900);margin-bottom:4px;">No. WhatsApp *</label>
            <input type="tel" id="buyer-wa" required placeholder="08xxxxxxxxxx" style="width:100%;padding:9px 12px;border:1px solid var(--slate-200);border-radius:8px;font-size:13.5px;" />
          </div>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--navy-900);margin-bottom:4px;">Institusi / Kampus</label>
            <input type="text" id="buyer-org" placeholder="Opsional (contoh: Universitas Gadjah Mada)" style="width:100%;padding:9px 12px;border:1px solid var(--slate-200);border-radius:8px;font-size:13.5px;" />
          </div>
          <div class="modal-footer" style="margin-top:6px;">
            <button type="button" class="btn btn-outline" data-close-modal="plan-modal">Batal</button>
            <button type="submit" class="btn btn-primary">Lanjut ke Pembayaran</button>
          </div>
        </form>
      `;

      body.querySelector('[data-close-modal]').addEventListener('click', () => closeModal('plan-modal'));
      document.getElementById('plan-biodata-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const buyer = {
          name: document.getElementById('buyer-name').value.trim(),
          email: document.getElementById('buyer-email').value.trim(),
          wa: document.getElementById('buyer-wa').value.trim(),
          org: document.getElementById('buyer-org').value.trim()
        };
        renderQrisStep(buyer);
      });
    }

    function renderQrisStep(buyer) {
      const orgLine = buyer.org ? `\nInstitusi: ${buyer.org}` : '';
      const waMessage = encodeURIComponent(
        `Halo Admin Responly, saya ingin konfirmasi pembayaran:\n` +
        `Paket: ${plan.name} (${plan.priceLabel}${plan.period})\n` +
        `Nama: ${buyer.name}\n` +
        `Email: ${buyer.email}\n` +
        `No. WA: ${buyer.wa}${orgLine}`
      );
      const waUrl = `https://wa.me/6288123456789?text=${waMessage}`;

      body.innerHTML = `
        <div style="background:var(--bg-soft-blue);border:1px solid var(--blue-100);border-radius:12px;padding:14px 16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:16px;color:var(--navy-900);">Paket ${escapeHtml(plan.name)}</strong>
            <span class="badge badge-blue">${escapeHtml(plan.priceLabel)}${escapeHtml(plan.period)}</span>
          </div>
          <p style="font-size:12.5px;color:var(--slate-600);margin:0;">
            Pemesan: <strong>${escapeHtml(buyer.name)}</strong> (${escapeHtml(buyer.wa)})
          </p>
        </div>
        <div style="margin-top:14px;text-align:center;">
          <p style="font-size:13px;color:var(--slate-600);margin-bottom:10px;">
            Scan QRIS di bawah ini dengan aplikasi pembayaran Anda, lalu konfirmasi ke WhatsApp kami.
          </p>
          <img src="qris.jpg" alt="QRIS Pembayaran Responly" style="width:100%;max-width:230px;display:block;margin:0 auto 12px;border-radius:10px;border:1px solid var(--slate-200);background:#fff;padding:6px;" />
          <div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:10px 12px;font-size:12.5px;text-align:left;line-height:1.45;">
            Setelah membayar, tekan tombol di bawah untuk mengirim bukti pembayaran ke WhatsApp. Pesanan diproses setelah pembayaran diverifikasi admin.
          </div>
        </div>
        <div class="modal-footer" style="flex-direction:column;gap:8px;align-items:stretch;">
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="background:#0e5a78;border-color:#0e5a78;justify-content:center;text-decoration:none;">
            Konfirmasi Pembayaran via WhatsApp
          </a>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" id="back-to-biodata-btn" style="flex:1;justify-content:center;">Ubah Biodata</button>
            <button type="button" class="btn btn-outline" data-close-modal="plan-modal" style="flex:1;justify-content:center;">Tutup</button>
          </div>
        </div>
      `;

      body.querySelector('[data-close-modal]').addEventListener('click', () => closeModal('plan-modal'));
      document.getElementById('back-to-biodata-btn').addEventListener('click', renderBiodataStep);
    }

    if (isPaid) {
      renderBiodataStep();
    } else {
      body.innerHTML = `
        <div style="background:var(--bg-soft-blue);border:1px solid var(--blue-100);border-radius:12px;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:17px;color:var(--navy-900);">Paket ${escapeHtml(plan.name)}</strong>
            <span class="badge badge-blue">${escapeHtml(plan.priceLabel)}${escapeHtml(plan.period)}</span>
          </div>
          <p style="font-size:13px;color:var(--slate-600);margin-bottom:10px;">${escapeHtml(plan.tagline)}</p>
          <ul class="plan-features" style="gap:7px;">
            ${plan.features.map((f) => `<li><i data-lucide="check"></i> ${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" data-close-modal="plan-modal">Batal</button>
          <button type="button" class="btn btn-primary" id="confirm-activate-plan-btn">
            ${state.isAuthenticated ? 'Aktifkan Paket Sekarang' : 'Pilih Paket & Lanjutkan'}
          </button>
        </div>
      `;

      body.querySelector('[data-close-modal]').addEventListener('click', () => closeModal('plan-modal'));
      document.getElementById('confirm-activate-plan-btn').addEventListener('click', () => {
        closeModal('plan-modal');
        if (state.isAuthenticated) {
          state.selectedPlan = plan.id;
          logActivity(`Mengaktifkan paket langganan ${plan.name}`, 'credit-card');
          saveState();
          renderSidebarState();
          renderCurrentPageContent(state.activePage);
          refreshIcons();
          showToast(`Paket ${plan.name} berhasil diaktifkan!`, 'success');
        } else {
          state.pendingPlan = plan.id;
          saveState();
          showToast(`Paket ${plan.name} dipilih. Silakan masuk atau daftar untuk mengaktifkan.`, 'info');
          showAuthView('register');
        }
      });
    }

    openModal('plan-modal');
    refreshIcons();
  }

  function handleSettingsProfileSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('settings-name').value.trim();
    const email = document.getElementById('settings-email').value.trim();
    const institution = document.getElementById('settings-institution').value.trim();

    if (!name || !email) {
      showToast('Nama dan email tidak boleh kosong.', 'error');
      return;
    }
    state.user = { name, email, institution };
    logActivity('Memperbarui informasi profil peneliti', 'user');
    saveState();
    renderSidebarState();
    refreshIcons();
    showToast('Profil peneliti berhasil disimpan.', 'success');
  }

  /* ---------------------------------------------------------
     13. EMBEDDED RESPONLY AI ASSISTANT ENGINE
  --------------------------------------------------------- */
  let aiPanelOpen = false;
  let speechRecognition = null;
  let isListening = false;

  function renderAIWidgetState() {
    const modePill = document.getElementById('ai-mode-pill');
    if (modePill) modePill.textContent = 'Prototype AI';
    renderAIMessages();
  }

  function openAIPanel(initialPrompt = null) {
    aiPanelOpen = true;
    document.getElementById('ai-panel').classList.remove('hidden');
    renderAIMessages();
    refreshIcons();

    if (initialPrompt) {
      processAIUserMessage(initialPrompt);
    } else {
      document.getElementById('ai-chat-input').focus();
    }
  }

  function closeAIPanel() {
    aiPanelOpen = false;
    document.getElementById('ai-panel').classList.add('hidden');
  }

  function scoreParticipantForQuery(participant, text) {
    const q = text.toLowerCase();
    let score = 0;
    const haystack = [
      participant.name,
      participant.domicile,
      participant.occupation,
      participant.interest,
      participant.gender,
      participant.bio,
      ...participant.tags,
      ...participant.methods
    ].join(' ').toLowerCase();

    const keywords = q.split(/[\s,.;!?]+/).filter((w) => w.length >= 2);
    keywords.forEach((kw) => {
      if (haystack.includes(kw)) score += 3;
    });

    if (q.includes('mahasiswa') && participant.occupation.toLowerCase().includes('mahasiswa')) score += 4;
    if (q.includes('umkm') && (haystack.includes('umkm') || participant.occupation === 'Wirausaha')) score += 5;
    if (q.includes('ai') && haystack.includes('ai')) score += 4;
    if (q.includes('wawancara') || q.includes('interview')) {
      if (participant.methods.includes('Interview')) score += 2;
    }
    if (q.includes('survei') || q.includes('survey') || q.includes('kuesioner')) {
      if (participant.methods.includes('Survey')) score += 2;
    }
    if (q.includes('muda') || q.includes('gen-z') || q.includes('gen z')) {
      if (participant.age <= 25) score += 3;
    }
    return score;
  }

  function buildLocalAIReply(userText) {
    const q = userText.toLowerCase();
    const activeProj = state.projects.find((p) => p.status === 'Active') || state.projects[0];

    // 1. Progress / Analytics Summary
    if (
      q.includes('ringkas') || q.includes('progres') || q.includes('analitik') ||
      q.includes('status') || q.includes('statistik') || q.includes('laporan')
    ) {
      const totalProj = state.projects.length;
      const activeCount = state.projects.filter((p) => p.status === 'Active').length;
      const target = state.projects.reduce((s, p) => s + (Number(p.targetCount) || 0), 0);
      const collected = state.invitations.filter((i) => i.status === 'Accepted' || i.status === 'Completed').length;
      const completed = state.invitations.filter((i) => i.status === 'Completed').length;
      const pct = target > 0 ? Math.round((collected / target) * 100) : 0;

      const invitedIds = new Set(state.invitations.map((i) => i.participantId));
      const uninvitedCount = DUMMY_PARTICIPANTS.filter((p) => !invitedIds.has(p.id)).length;

      return {
        text: `Berikut ringkasan riset Anda saat ini:
          <ul>
            <li><strong>Proyek:</strong> ${totalProj} total (${activeCount} sedang aktif)</li>
            <li><strong>Progres Target:</strong> ${collected} dari ${target} responden terkonfirmasi (<strong>${pct}%</strong>)</li>
            <li><strong>Selesai Penuh:</strong> ${completed} responden berstatus Completed</li>
            <li><strong>Peluang Rekrutmen:</strong> Masih ada ${uninvitedCount} calon responden yang belum Anda undang</li>
          </ul>`,
        actionCard: activeProj ? {
          label: 'Buka Halaman Analytics',
          type: 'goto',
          page: 'analytics'
        } : null
      };
    }

    // 2. Criteria & Research Project Drafting
    if (
      q.includes('kriteria') || q.includes('draf') || q.includes('ide') ||
      q.includes('buat proyek') || q.includes('judul') || q.includes('susun')
    ) {
      const tpl = AI_PROJECT_TEMPLATES[aiDraftCounter % AI_PROJECT_TEMPLATES.length];
      aiDraftCounter++;
      return {
        text: `Saya menyiapkan rancangan kriteria &amp; proyek penelitian yang siap pakai:
          <ul>
            <li><strong>Judul:</strong> ${escapeHtml(tpl.title)}</li>
            <li><strong>Metode:</strong> ${escapeHtml(tpl.method)} (Target: ${tpl.targetCount} responden)</li>
            <li><strong>Kriteria Inklusi:</strong> ${escapeHtml(tpl.criteria)}</li>
          </ul>`,
        draftTemplate: tpl
      };
    }

    // 3. Pricing / Quota
    if (q.includes('paket') || q.includes('harga') || q.includes('kuota') || q.includes('upgrade') || q.includes('plan')) {
      const plan = PLANS[state.selectedPlan] || PLANS.free;
      return {
        text: `Paket aktif Anda saat ini adalah <strong>${plan.name}</strong> (${plan.priceLabel}${plan.period}) dengan batas ${plan.maxProjects} proyek &amp; ${plan.maxParticipants} responden. Tersedia paket <strong>Free</strong> (Rp0), <strong>Pro</strong> (Rp49.000/bln), dan <strong>Research Team</strong> (Rp149.000/bln).`,
        actionCard: state.isAuthenticated ? { label: 'Kelola Paket di Settings', type: 'goto', page: 'settings' } : null
      };
    }

    // 4. Participant Recommendation / Search
    if (
      q.includes('rekomendasi') || q.includes('responden') || q.includes('cari') ||
      q.includes('cocok') || q.includes('kandidat') || q.includes('undang') ||
      q.includes('siapa') || q.includes('jakarta') || q.includes('bandung') ||
      q.includes('yogyakarta') || q.includes('mahasiswa') || q.includes('umkm') ||
      q.includes('ai') || q.includes('kesehatan')
    ) {
      const contextQuery = activeProj ? `${userText} ${activeProj.criteria} ${activeProj.method}` : userText;
      const ranked = DUMMY_PARTICIPANTS
        .map((p) => ({ participant: p, score: scoreParticipantForQuery(p, contextQuery) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => x.participant);

      const projName = activeProj ? `proyek <strong>"${escapeHtml(activeProj.title)}"</strong>` : 'kebutuhan riset Anda';
      return {
        text: `Berdasarkan kriteria ${projName}, berikut 3 kandidat responden yang paling relevan untuk segera diundang:`,
        recommendations: ranked,
        targetProjectId: activeProj ? activeProj.id : null
      };
    }

    // 5. Default Helpful Greeting
    return {
      text: `Saya siap membantu riset Anda di Responly! Anda bisa meminta saya untuk:
        <ul>
          <li><em>"Rekomendasikan responden untuk proyek aktif saya"</em></li>
          <li><em>"Cari mahasiswa di Yogyakarta atau Bandung"</em></li>
          <li><em>"Buatkan draf kriteria responden"</em></li>
          <li><em>"Ringkas progres pengumpulan data saya"</em></li>
        </ul>`
    };
  }

  function processAIUserMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;

    state.aiMessages.push({
      id: 'msg-u-' + Date.now(),
      role: 'user',
      text: escapeHtml(text)
    });
    saveState();
    renderAIMessages();

    const botReply = buildLocalAIReply(text);

    state.aiMessages.push({
      id: 'msg-b-' + (Date.now() + 1),
      role: 'bot',
      ...botReply
    });
    if (state.aiMessages.length > 30) {
      state.aiMessages = state.aiMessages.slice(-30);
    }
    saveState();
    renderAIMessages();
    refreshIcons();
  }

  function renderAIMessages() {
    const list = document.getElementById('ai-messages-list');
    if (!list) return;

    list.innerHTML = state.aiMessages.map((msg) => {
      let extraHTML = '';

      if (msg.recommendations && msg.recommendations.length) {
        const targetProjId = msg.targetProjectId || (state.projects[0] ? state.projects[0].id : '');
        extraHTML += `<div class="ai-rec-list">` + msg.recommendations.map((p) => {
          const already = targetProjId && state.invitations.some((i) => i.participantId === p.id && i.projectId === targetProjId);
          return `
            <div class="ai-rec-card">
              <div class="ai-rec-top">
                <strong>${escapeHtml(p.name)} (${p.age} thn)</strong>
                <span class="badge badge-soft-blue">${escapeHtml(p.responseRate)}</span>
              </div>
              <span class="ai-rec-meta">${escapeHtml(p.occupation)} · ${escapeHtml(p.domicile)} · ${escapeHtml(p.interest)}</span>
              <div class="ai-rec-actions">
                <button type="button" class="btn btn-outline" data-ai-view-profile="${p.id}">Lihat Profil</button>
                <button type="button" class="btn ${already ? 'btn-soft-blue' : 'btn-primary'}" data-ai-invite="${p.id}" data-ai-project="${escapeHtml(targetProjId)}" ${already ? 'disabled' : ''}>
                  ${already ? 'Sudah Diundang' : 'Invite Langsung'}
                </button>
              </div>
            </div>
          `;
        }).join('') + `</div>`;
      }

      if (msg.draftTemplate) {
        const tplJson = escapeHtml(JSON.stringify(msg.draftTemplate));
        extraHTML += `
          <div class="ai-action-card">
            <p>Ingin langsung memakai draf proyek ini ke form <strong>Create New Research</strong>?</p>
            <button type="button" class="btn btn-primary btn-sm" data-ai-apply-draft="${tplJson}">
              <i data-lucide="plus"></i><span>Gunakan Draf Proyek Ini</span>
            </button>
          </div>
        `;
      }

      if (msg.actionCard) {
        extraHTML += `
          <div class="ai-action-card">
            <button type="button" class="btn btn-soft-blue btn-sm" data-ai-goto="${escapeHtml(msg.actionCard.page)}">
              <span>${escapeHtml(msg.actionCard.label)}</span>
              <i data-lucide="arrow-right"></i>
            </button>
          </div>
        `;
      }

      return `
        <div class="ai-msg ${msg.role}">
          <div class="ai-bubble">${msg.text}${extraHTML}</div>
        </div>
      `;
    }).join('');

    list.scrollTop = list.scrollHeight;

    // Bind inline AI action buttons
    list.querySelectorAll('[data-ai-view-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.isAuthenticated) {
          showToast('Silakan masuk ke dashboard terlebih dahulu untuk melihat detail profil.', 'info');
          showAuthView('login');
          return;
        }
        openParticipantProfileModal(btn.dataset.aiViewProfile);
      });
    });

    list.querySelectorAll('[data-ai-invite]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.isAuthenticated) {
          showToast('Masuk ke dashboard dulu untuk mengirim undangan responden.', 'info');
          showAuthView('login');
          return;
        }
        const ok = inviteParticipantDirect(btn.dataset.aiInvite, btn.dataset.aiProject);
        if (ok) renderAIMessages();
      });
    });

    list.querySelectorAll('[data-ai-apply-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.isAuthenticated) {
          showToast('Masuk ke dashboard dulu untuk membuat proyek penelitian.', 'info');
          showAuthView('login');
          return;
        }
        try {
          const tpl = JSON.parse(btn.dataset.aiApplyDraft);
          navigateDashboardPage('my-research');
          openResearchModal(null, tpl);
        } catch (err) {
          openResearchModal();
        }
      });
    });

    list.querySelectorAll('[data-ai-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.isAuthenticated) {
          showAuthView('login');
          return;
        }
        navigateDashboardPage(btn.dataset.aiGoto);
      });
    });
  }

  function toggleVoiceInputForAI() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Browser ini belum mendukung Speech Recognition. Gunakan Chrome/Edge atau ketik langsung.', 'warning');
      return;
    }

    const micBtn = document.getElementById('ai-mic-btn');
    if (isListening && speechRecognition) {
      speechRecognition.stop();
      return;
    }

    speechRecognition = new SpeechRec();
    speechRecognition.lang = 'id-ID';
    speechRecognition.interimResults = false;

    speechRecognition.onstart = () => {
      isListening = true;
      micBtn.classList.add('listening');
      showToast('Silakan berbicara dalam Bahasa Indonesia...', 'info');
    };
    speechRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      document.getElementById('ai-chat-input').value = transcript;
      processAIUserMessage(transcript);
      document.getElementById('ai-chat-input').value = '';
    };
    speechRecognition.onerror = () => {
      showToast('Suara tidak tertangkap jelas, silakan coba lagi atau ketik pesan.', 'warning');
    };
    speechRecognition.onend = () => {
      isListening = false;
      micBtn.classList.remove('listening');
    };
    speechRecognition.start();
  }

  /* ---------------------------------------------------------
     14. MODALS & MOBILE SIDEBAR HELPERS
  --------------------------------------------------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-modal-title').textContent = title;
    document.getElementById('confirm-modal-message').textContent = message;
    confirmCallback = onConfirm;
    openModal('confirm-modal');
  }

  function renderEmptyStateHTML(icon, title, description, actionHTML = '') {
    return `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="${escapeHtml(icon)}"></i></div>
        <h4>${escapeHtml(title)}</h4>
        <p>${escapeHtml(description)}</p>
        ${actionHTML}
      </div>
    `;
  }

  function openMobileSidebar() {
    document.getElementById('app-sidebar').classList.add('open');
    const ov = document.getElementById('sidebar-overlay');
    ov.classList.remove('hidden');
    ov.classList.add('active');
  }

  function closeMobileSidebar() {
    document.getElementById('app-sidebar').classList.remove('open');
    const ov = document.getElementById('sidebar-overlay');
    ov.classList.add('hidden');
    ov.classList.remove('active');
  }

  /* ---------------------------------------------------------
     15. EVENT BINDINGS
  --------------------------------------------------------- */
  function bindEvents() {
    document.querySelectorAll('[data-scroll]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetEl = document.getElementById(link.dataset.scroll);
        if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('mobile-nav-drawer').classList.add('hidden');
        document.querySelectorAll('.nav-link').forEach((n) => n.classList.remove('active'));
        if (link.classList.contains('nav-link')) link.classList.add('active');
      });
    });

    document.getElementById('mobile-nav-toggle').addEventListener('click', () => {
      document.getElementById('mobile-nav-drawer').classList.toggle('hidden');
    });

    ['nav-login-btn', 'mobile-login-btn', 'footer-login-btn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => showAuthView('login'));
    });

    ['nav-get-started-btn', 'mobile-get-started-btn', 'hero-get-started-btn', 'footer-register-btn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => showAuthView('register'));
    });

    document.getElementById('hero-explore-btn').addEventListener('click', () => {
      document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('footer-demo-btn').addEventListener('click', handleDemoLogin);

    document.querySelectorAll('#landing-pricing-grid .choose-plan-btn').forEach((btn) => {
      btn.addEventListener('click', () => openPlanSimulationModal(btn.dataset.plan));
    });

    document.getElementById('auth-back-landing-btn').addEventListener('click', showLandingView);
    document.getElementById('tab-login').addEventListener('click', () => setAuthMode('login'));
    document.getElementById('tab-register').addEventListener('click', () => setAuthMode('register'));
    document.getElementById('auth-form').addEventListener('submit', handleAuthSubmit);
    document.getElementById('auth-demo-login-btn').addEventListener('click', handleDemoLogin);

    document.getElementById('toggle-password-btn').addEventListener('click', () => {
      const input = document.getElementById('auth-password');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    document.querySelectorAll('.sidebar-link').forEach((btn) => {
      btn.addEventListener('click', () => navigateDashboardPage(btn.dataset.page));
    });

    document.getElementById('sidebar-upgrade-btn').addEventListener('click', () => navigateDashboardPage('settings'));
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('sidebar-brand-btn').addEventListener('click', () => navigateDashboardPage('overview'));

    document.getElementById('mobile-sidebar-btn').addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-close-btn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-overlay').addEventListener('click', closeMobileSidebar);

    document.getElementById('topbar-create-research-btn').addEventListener('click', () => openResearchModal());
    document.getElementById('topbar-find-btn').addEventListener('click', () => navigateDashboardPage('find-participants'));
    document.getElementById('topbar-ai-btn').addEventListener('click', () => openAIPanel());
    document.getElementById('btn-open-create-research').addEventListener('click', () => openResearchModal());

    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => navigateDashboardPage(btn.dataset.goto));
    });

    ['research-search-input', 'research-status-filter', 'research-method-filter'].forEach((id) => {
      const evt = id.includes('input') ? 'input' : 'change';
      document.getElementById(id).addEventListener(evt, renderMyResearchPage);
    });
    document.getElementById('research-form').addEventListener('submit', handleResearchFormSubmit);

    document.getElementById('btn-ai-autofill-research').addEventListener('click', () => {
      const tpl = AI_PROJECT_TEMPLATES[aiDraftCounter % AI_PROJECT_TEMPLATES.length];
      aiDraftCounter++;
      document.getElementById('research-title').value = tpl.title;
      document.getElementById('research-description').value = tpl.description;
      document.getElementById('research-method').value = tpl.method;
      document.getElementById('research-target').value = tpl.targetCount;
      document.getElementById('research-criteria').value = tpl.criteria;
      showToast('Draf proyek penelitian diisi otomatis oleh Responly AI.', 'success');
    });

    ['participant-search-input', 'filter-age', 'filter-gender', 'filter-domicile', 'filter-occupation', 'filter-interest', 'invite-target-project'].forEach((id) => {
      const evt = id.includes('input') ? 'input' : 'change';
      document.getElementById(id).addEventListener(evt, renderFindParticipantsPage);
    });
    document.getElementById('reset-participant-filters-btn').addEventListener('click', resetParticipantFilters);

    document.getElementById('btn-ai-match-participants').addEventListener('click', () => {
      openAIPanel('Rekomendasikan responden untuk proyek aktif saya');
    });
    document.getElementById('btn-ai-summarize-analytics').addEventListener('click', () => {
      openAIPanel('Ringkas progres pengumpulan data penelitian saya');
    });

    document.getElementById('invite-form').addEventListener('submit', handleInviteSubmit);

    ['my-participants-search', 'my-participants-status-filter', 'my-participants-project-filter'].forEach((id) => {
      const evt = id.includes('search') ? 'input' : 'change';
      document.getElementById(id).addEventListener(evt, renderMyParticipantsPage);
    });

    document.getElementById('settings-profile-form').addEventListener('submit', handleSettingsProfileSubmit);
    document.getElementById('btn-reset-demo-data').addEventListener('click', () => {
      openConfirmModal(
        'Reset Data Simulasi',
        'Semua proyek, undangan, dan perubahan profil akan dikembalikan ke data awal demo Responly. Lanjutkan?',
        () => {
          const fresh = createDefaultState();
          fresh.isAuthenticated = true;
          fresh.activePage = 'settings';
          state = fresh;
          saveState();
          renderDashboardAll();
          renderAIWidgetState();
          refreshIcons();
          showToast('Data simulasi berhasil dikembalikan ke kondisi awal.', 'success');
        }
      );
    });

    document.getElementById('confirm-modal-ok-btn').addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeModal('confirm-modal');
      if (typeof cb === 'function') cb();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (aiPanelOpen) closeAIPanel();
      }
    });

    // AI Embed Widget Events
    document.getElementById('ai-fab-btn').addEventListener('click', () => {
      if (aiPanelOpen) closeAIPanel();
      else openAIPanel();
    });
    document.getElementById('ai-close-btn').addEventListener('click', closeAIPanel);
    document.getElementById('ai-clear-chat-btn').addEventListener('click', () => {
      state.aiMessages = createDefaultState().aiMessages;
      saveState();
      renderAIMessages();
      refreshIcons();
      showToast('Percakapan AI dibersihkan.', 'info');
    });
    document.getElementById('ai-chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('ai-chat-input');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      processAIUserMessage(val);
    });
    document.querySelectorAll('[data-ai-prompt]').forEach((chip) => {
      chip.addEventListener('click', () => processAIUserMessage(chip.dataset.aiPrompt));
    });
    document.getElementById('ai-mic-btn').addEventListener('click', toggleVoiceInputForAI);
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    renderView();
  });
})();
