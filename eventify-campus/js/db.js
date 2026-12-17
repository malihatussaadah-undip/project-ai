window.Eventify = window.Eventify || {};

window.Eventify.DB = (function () {
  const STORAGE_KEY = 'eventify_campus_db_v1';
  const SESSION_KEY = 'eventify_campus_session_v1';

  const PLANS = {
    free: {
      id: 'free',
      name: 'Free',
      price: 0,
      priceLabel: 'Rp0/bulan',
      maxActiveEvents: 1,
      maxParticipantsPerEvent: 30,
      features: [
        '1 active event',
        'Maksimal 30 peserta per event',
        'Basic registration form',
        'Basic organizer dashboard'
      ],
      capabilities: {
        qrAttendance: false,
        certificates: false,
        exportCsv: false,
        analytics: false,
        multiOrganizer: false,
        customBranding: false,
        sponsorManagement: false
      }
    },
    pro: {
      id: 'pro',
      name: 'Pro',
      price: 49000,
      priceLabel: 'Rp49.000/bulan',
      maxActiveEvents: 5,
      maxParticipantsPerEvent: 500,
      features: [
        'Maksimal 5 active events',
        'Maksimal 500 peserta per event',
        'QR Code Attendance scanner',
        'Automated E-Certificate generator',
        'Export participant data (CSV)',
        'Event analytics & conversion funnel'
      ],
      capabilities: {
        qrAttendance: true,
        certificates: true,
        exportCsv: true,
        analytics: true,
        multiOrganizer: false,
        customBranding: false,
        sponsorManagement: false
      }
    },
    business: {
      id: 'business',
      name: 'Business',
      price: 99000,
      priceLabel: 'Rp99.000/bulan',
      maxActiveEvents: 9999,
      maxParticipantsPerEvent: 1500,
      features: [
        'Unlimited active events',
        'Maksimal 1.500 peserta per event',
        'Semua fitur paket Pro',
        'Multiple organizer accounts',
        'Custom branding organisasi',
        'Advanced analytics & insights',
        'Sponsor management workspace'
      ],
      capabilities: {
        qrAttendance: true,
        certificates: true,
        exportCsv: true,
        analytics: true,
        multiOrganizer: true,
        customBranding: true,
        sponsorManagement: true
      }
    }
  };

  const CATEGORIES = [
    'Seminar',
    'Workshop',
    'Kompetisi',
    'Festival & Konser',
    'Webinar',
    'Pelatihan',
    'Rapat & Organisasi'
  ];

  function makeSvgPoster(title, subtitle, accent = '#6C4CE3', bg = '#F1EDFF') {
    const safeTitle = String(title).replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 32);
    const safeSub = String(subtitle).replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 42);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420">
      <rect width="800" height="420" fill="${bg}"/>
      <circle cx="720" cy="70" r="150" fill="${accent}" opacity="0.14"/>
      <circle cx="90" cy="360" r="120" fill="${accent}" opacity="0.1"/>
      <rect x="48" y="138" width="44" height="5" rx="2.5" fill="${accent}"/>
      <text x="48" y="196" font-family="Poppins, Inter, sans-serif" font-size="38" font-weight="700" fill="#0F172A">${safeTitle}</text>
      <text x="48" y="242" font-family="Inter, sans-serif" font-size="20" font-weight="500" fill="#475569">${safeSub}</text>
      <rect x="48" y="330" width="210" height="42" rx="10" fill="#FFFFFF" stroke="${accent}" stroke-opacity="0.25"/>
      <text x="153" y="356" font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="${accent}" text-anchor="middle">Eventify Campus</text>
    </svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function createSeedData() {
    const users = [
      {
        id: 'usr-org-1',
        name: 'Raka Pratama',
        email: 'bem.fti@kampus.ac.id',
        password: '123',
        role: 'organizer',
        phone: '081234567890',
        campus: 'Universitas Nusantara',
        faculty: 'Fakultas Teknologi Informasi',
        orgId: 'org-1',
        status: 'active',
        createdAt: '2026-10-01T08:00:00Z'
      },
      {
        id: 'usr-org-2',
        name: 'Sinta Maharani',
        email: 'hima.si@kampus.ac.id',
        password: '123',
        role: 'organizer',
        phone: '081298765432',
        campus: 'Universitas Nusantara',
        faculty: 'Sistem Informasi',
        orgId: 'org-2',
        status: 'active',
        createdAt: '2026-10-08T09:00:00Z'
      },
      {
        id: 'usr-org-3',
        name: 'Dimas Wijaya',
        email: 'ukm.musik@kampus.ac.id',
        password: '123',
        role: 'organizer',
        phone: '081345678901',
        campus: 'Institut Teknologi Merdeka',
        faculty: 'Unit Kegiatan Mahasiswa',
        orgId: 'org-3',
        status: 'active',
        createdAt: '2026-10-15T10:30:00Z'
      },
      {
        id: 'usr-part-1',
        name: 'Nadia Putri',
        email: 'nadia.putri@mahasiswa.ac.id',
        password: '123',
        role: 'participant',
        phone: '085611223344',
        campus: 'Universitas Nusantara',
        faculty: 'Teknik Informatika',
        orgId: null,
        status: 'active',
        createdAt: '2026-10-18T11:00:00Z'
      },
      {
        id: 'usr-part-2',
        name: 'Bagas Adi Nugroho',
        email: 'bagas.adi@mahasiswa.ac.id',
        password: '123',
        role: 'participant',
        phone: '085722334455',
        campus: 'Universitas Nusantara',
        faculty: 'Manajemen Bisnis',
        orgId: null,
        status: 'active',
        createdAt: '2026-10-20T14:20:00Z'
      },
      {
        id: 'usr-part-3',
        name: 'Clara Salsabila',
        email: 'clara.s@mahasiswa.ac.id',
        password: '123',
        role: 'participant',
        phone: '085833445566',
        campus: 'Institut Teknologi Merdeka',
        faculty: 'Desain Komunikasi Visual',
        orgId: null,
        status: 'active',
        createdAt: '2026-10-22T15:40:00Z'
      },
      {
        id: 'usr-admin-1',
        name: 'Arif Hidayat (Super Admin)',
        email: 'admin@eventifycampus.id',
        password: '123',
        role: 'admin',
        phone: '081100009999',
        campus: 'Eventify Campus HQ',
        faculty: 'Platform Operations',
        orgId: null,
        status: 'active',
        createdAt: '2026-09-01T00:00:00Z'
      }
    ];

    const organizations = [
      {
        id: 'org-1',
        name: 'BEM Fakultas Teknologi Informasi',
        type: 'BEM',
        campus: 'Universitas Nusantara',
        email: 'bem.fti@kampus.ac.id',
        phone: '081234567890',
        bio: 'Badan Eksekutif Mahasiswa FTI yang mewadahi seminar teknologi, hackathon, dan pengembangan karier mahasiswa.',
        verified: true,
        plan: 'pro',
        subscriptionStatus: 'active',
        customAccent: '#6C4CE3',
        members: [
          { name: 'Raka Pratama', email: 'bem.fti@kampus.ac.id', role: 'Ketua Pelaksana' },
          { name: 'Aulia Rahma', email: 'aulia.fti@kampus.ac.id', role: 'Sekretaris Acara' },
          { name: 'Fajar Ramadhan', email: 'fajar.fti@kampus.ac.id', role: 'Koordinator Registrasi' }
        ],
        sponsors: [
          { name: 'Dicoding Indonesia', tier: 'Platinum', amount: 5000000, status: 'Confirmed' },
          { name: 'CloudKita ID', tier: 'Gold', amount: 2500000, status: 'Confirmed' }
        ],
        createdAt: '2026-10-01T08:00:00Z'
      },
      {
        id: 'org-2',
        name: 'HIMA Sistem Informasi',
        type: 'HIMA',
        campus: 'Universitas Nusantara',
        email: 'hima.si@kampus.ac.id',
        phone: '081298765432',
        bio: 'Himpunan Mahasiswa Sistem Informasi fokus pada UI/UX, Product Management, dan Data Analytics.',
        verified: true,
        plan: 'business',
        subscriptionStatus: 'active',
        customAccent: '#6C4CE3',
        members: [
          { name: 'Sinta Maharani', email: 'hima.si@kampus.ac.id', role: 'Project Lead' }
        ],
        sponsors: [
          { name: 'StartupHub Nusantara', tier: 'Gold', amount: 3000000, status: 'Negotiation' }
        ],
        createdAt: '2026-10-08T09:00:00Z'
      },
      {
        id: 'org-3',
        name: 'UKM Seni & Musik Kampus',
        type: 'UKM',
        campus: 'Institut Teknologi Merdeka',
        email: 'ukm.musik@kampus.ac.id',
        phone: '081345678901',
        bio: 'Unit Kegiatan Mahasiswa yang menyelenggarakan konser amal, festival seni, dan showcase band kampus.',
        verified: false,
        plan: 'free',
        subscriptionStatus: 'active',
        customAccent: '#6C4CE3',
        members: [
          { name: 'Dimas Wijaya', email: 'ukm.musik@kampus.ac.id', role: 'Ketua UKM' }
        ],
        sponsors: [],
        createdAt: '2026-10-15T10:30:00Z'
      }
    ];

    const events = [
      {
        id: 'evt-101',
        orgId: 'org-1',
        name: 'Campus Tech Summit 2026: AI & Future Careers',
        description:
          'Seminar nasional dan sesi panel bersama praktisi industri teknologi membahas penerapan Artificial Intelligence di dunia kerja, portofolio produk digital, serta strategi menembus perusahaan teknologi.',
        category: 'Seminar',
        date: '2026-12-24',
        startTime: '09:00',
        endTime: '15:00',
        location: 'Auditorium Utama Gedung A, Universitas Nusantara',
        deadline: '2026-12-22',
        quota: 250,
        price: 0,
        posterUrl: makeSvgPoster('Campus Tech Summit 2026', 'AI & Future Careers • BEM FTI', '#6C4CE3', '#F1EDFF'),
        contactName: 'Raka Pratama',
        contactPhone: '081234567890',
        status: 'published',
        views: 1240,
        createdAt: '2026-11-12T08:00:00Z'
      },
      {
        id: 'evt-102',
        orgId: 'org-1',
        name: 'UI/UX Design Sprint & Figma Bootcamp',
        description:
          'Workshop intensif satu hari merancang desain aplikasi mobile SaaS dari riset pengguna, wireframing, design system, hingga interactive prototype siap portofolio.',
        category: 'Workshop',
        date: '2026-12-22',
        startTime: '13:00',
        endTime: '17:30',
        location: 'Lab Inovasi Digital Lt. 3, FTI',
        deadline: '2026-12-20',
        quota: 80,
        price: 25000,
        posterUrl: makeSvgPoster('UI/UX Design Sprint', 'Hands-on Figma Bootcamp • Kuota Terbatas', '#5838CE', '#EEF2FF'),
        contactName: 'Aulia Rahma',
        contactPhone: '081255667788',
        status: 'published',
        views: 860,
        createdAt: '2026-11-18T10:00:00Z'
      },
      {
        id: 'evt-103',
        orgId: 'org-1',
        name: 'Hackathon Inovasi Kampus 48 Jam',
        description:
          'Kompetisi pengembangan solusi digital untuk permasalahan kampus berkelanjutan. Terbuka untuk tim mahasiswa lintas jurusan dengan total hadiah Rp15.000.000 dan mentoring intensif.',
        category: 'Kompetisi',
        date: '2027-01-10',
        startTime: '08:00',
        endTime: '18:00',
        location: 'Student Center Hall & Co-Working Space',
        deadline: '2027-01-05',
        quota: 150,
        price: 50000,
        posterUrl: makeSvgPoster('Hackathon Inovasi Kampus', '48 Hours Build • Total Hadiah 15 Juta', '#4F46E5', '#F1EDFF'),
        contactName: 'Fajar Ramadhan',
        contactPhone: '081377889900',
        status: 'published',
        views: 980,
        createdAt: '2026-11-25T12:00:00Z'
      },
      {
        id: 'evt-104',
        orgId: 'org-1',
        name: 'Musyawarah Kerja & Pelatihan Panitia',
        description:
          'Pelatihan internal manajemen acara, penyusunan proposal sponsorship, dan penggunaan Eventify Campus untuk calon panitia divisi acara BEM FTI.',
        category: 'Pelatihan',
        date: '2026-12-28',
        startTime: '10:00',
        endTime: '14:00',
        location: 'Ruang Rapat Senat FTI 204',
        deadline: '2026-12-26',
        quota: 45,
        price: 0,
        posterUrl: makeSvgPoster('Pelatihan Panitia Acara', 'Internal Capacity Building • BEM FTI', '#7C3AED', '#F5F3FF'),
        contactName: 'Raka Pratama',
        contactPhone: '081234567890',
        status: 'draft',
        views: 112,
        createdAt: '2026-12-01T09:00:00Z'
      },
      {
        id: 'evt-201',
        orgId: 'org-2',
        name: 'Product Management 101: From Idea to MVP',
        description:
          'Belajar menyusun PRD, prioritas backlog, serta metrik produk bersama Product Manager alumni yang berkarier di perusahaan teknologi nasional.',
        category: 'Webinar',
        date: '2026-12-21',
        startTime: '19:00',
        endTime: '21:00',
        location: 'Online via Zoom Meeting (Link dikirim setelah daftar)',
        deadline: '2026-12-20',
        quota: 300,
        price: 0,
        posterUrl: makeSvgPoster('Product Management 101', 'Live Webinar • HIMA Sistem Informasi', '#6C4CE3', '#F1EDFF'),
        contactName: 'Sinta Maharani',
        contactPhone: '081298765432',
        status: 'published',
        views: 740,
        createdAt: '2026-11-20T14:00:00Z'
      },
      {
        id: 'evt-301',
        orgId: 'org-3',
        name: 'Harmoni Senja: Campus Acoustic Festival',
        description:
          'Malam apresiasi musik mahasiswa menampilkan 8 band akustik kampus, bazar UMKM mahasiswa, dan penggalangan dana pendidikan.',
        category: 'Festival & Konser',
        date: '2026-12-27',
        startTime: '16:00',
        endTime: '21:30',
        location: 'Lapangan Parkir Timur ITM',
        deadline: '2026-12-25',
        quota: 30,
        price: 15000,
        posterUrl: makeSvgPoster('Harmoni Senja Acoustic', 'Campus Music Festival • UKM Seni Musik', '#8B5CF6', '#FAF5FF'),
        contactName: 'Dimas Wijaya',
        contactPhone: '081345678901',
        status: 'published',
        views: 530,
        createdAt: '2026-11-28T16:00:00Z'
      }
    ];

    const registrations = [
      {
        id: 'reg-1',
        eventId: 'evt-101',
        userId: 'usr-part-1',
        fullName: 'Nadia Putri',
        email: 'nadia.putri@mahasiswa.ac.id',
        phone: '085611223344',
        campusFaculty: 'Universitas Nusantara — Teknik Informatika',
        ticketCode: 'EVT101-NADIA-901',
        qrPayload: 'EVENTIFY|EVT101-NADIA-901|evt-101',
        paymentStatus: 'free',
        attendanceStatus: 'checked_in',
        registeredAt: '2026-11-28T09:15:00Z',
        checkedInAt: '2026-12-04T08:45:00Z'
      },
      {
        id: 'reg-2',
        eventId: 'evt-101',
        userId: 'usr-part-2',
        fullName: 'Bagas Adi Nugroho',
        email: 'bagas.adi@mahasiswa.ac.id',
        phone: '085722334455',
        campusFaculty: 'Universitas Nusantara — Manajemen Bisnis',
        ticketCode: 'EVT101-BAGAS-902',
        qrPayload: 'EVENTIFY|EVT101-BAGAS-902|evt-101',
        paymentStatus: 'free',
        attendanceStatus: 'registered',
        registeredAt: '2026-11-29T10:30:00Z',
        checkedInAt: null
      },
      {
        id: 'reg-3',
        eventId: 'evt-101',
        userId: 'usr-part-3',
        fullName: 'Clara Salsabila',
        email: 'clara.s@mahasiswa.ac.id',
        phone: '085833445566',
        campusFaculty: 'Institut Teknologi Merdeka — DKV',
        ticketCode: 'EVT101-CLARA-903',
        qrPayload: 'EVENTIFY|EVT101-CLARA-903|evt-101',
        paymentStatus: 'free',
        attendanceStatus: 'checked_in',
        registeredAt: '2026-11-30T13:12:00Z',
        checkedInAt: '2026-12-04T08:52:00Z'
      },
      {
        id: 'reg-4',
        eventId: 'evt-101',
        userId: null,
        fullName: 'Reza Kurniawan',
        email: 'reza.k@mahasiswa.ac.id',
        phone: '082144556677',
        campusFaculty: 'Universitas Nusantara — Sistem Informasi',
        ticketCode: 'EVT101-REZA-904',
        qrPayload: 'EVENTIFY|EVT101-REZA-904|evt-101',
        paymentStatus: 'free',
        attendanceStatus: 'registered',
        registeredAt: '2026-12-01T14:20:00Z',
        checkedInAt: null
      },
      {
        id: 'reg-5',
        eventId: 'evt-101',
        userId: null,
        fullName: 'Tiara Kusuma',
        email: 'tiara.k@mahasiswa.ac.id',
        phone: '082255667788',
        campusFaculty: 'Universitas Nusantara — Ilmu Komunikasi',
        ticketCode: 'EVT101-TIARA-905',
        qrPayload: 'EVENTIFY|EVT101-TIARA-905|evt-101',
        paymentStatus: 'free',
        attendanceStatus: 'checked_in',
        registeredAt: '2026-12-02T09:05:00Z',
        checkedInAt: '2026-12-04T09:02:00Z'
      },
      {
        id: 'reg-6',
        eventId: 'evt-102',
        userId: 'usr-part-1',
        fullName: 'Nadia Putri',
        email: 'nadia.putri@mahasiswa.ac.id',
        phone: '085611223344',
        campusFaculty: 'Universitas Nusantara — Teknik Informatika',
        ticketCode: 'EVT102-NADIA-906',
        qrPayload: 'EVENTIFY|EVT102-NADIA-906|evt-102',
        paymentStatus: 'paid',
        attendanceStatus: 'registered',
        registeredAt: '2026-12-02T16:45:00Z',
        checkedInAt: null
      },
      {
        id: 'reg-7',
        eventId: 'evt-102',
        userId: 'usr-part-3',
        fullName: 'Clara Salsabila',
        email: 'clara.s@mahasiswa.ac.id',
        phone: '085833445566',
        campusFaculty: 'Institut Teknologi Merdeka — DKV',
        ticketCode: 'EVT102-CLARA-907',
        qrPayload: 'EVENTIFY|EVT102-CLARA-907|evt-102',
        paymentStatus: 'paid',
        attendanceStatus: 'checked_in',
        registeredAt: '2026-12-03T11:20:00Z',
        checkedInAt: '2026-12-04T09:10:00Z'
      },
      {
        id: 'reg-8',
        eventId: 'evt-102',
        userId: null,
        fullName: 'Kevin Hartono',
        email: 'kevin.h@mahasiswa.ac.id',
        phone: '081988776655',
        campusFaculty: 'Universitas Nusantara — Teknik Komputer',
        ticketCode: 'EVT102-KEVIN-908',
        qrPayload: 'EVENTIFY|EVT102-KEVIN-908|evt-102',
        paymentStatus: 'pending',
        attendanceStatus: 'registered',
        registeredAt: '2026-12-03T18:10:00Z',
        checkedInAt: null
      },
      {
        id: 'reg-9',
        eventId: 'evt-103',
        userId: 'usr-part-2',
        fullName: 'Bagas Adi Nugroho',
        email: 'bagas.adi@mahasiswa.ac.id',
        phone: '085722334455',
        campusFaculty: 'Universitas Nusantara — Manajemen Bisnis',
        ticketCode: 'EVT103-BAGAS-909',
        qrPayload: 'EVENTIFY|EVT103-BAGAS-909|evt-103',
        paymentStatus: 'paid',
        attendanceStatus: 'registered',
        registeredAt: '2026-12-03T20:00:00Z',
        checkedInAt: null
      },
      {
        id: 'reg-10',
        eventId: 'evt-201',
        userId: 'usr-part-1',
        fullName: 'Nadia Putri',
        email: 'nadia.putri@mahasiswa.ac.id',
        phone: '085611223344',
        campusFaculty: 'Universitas Nusantara — Teknik Informatika',
        ticketCode: 'EVT201-NADIA-910',
        qrPayload: 'EVENTIFY|EVT201-NADIA-910|evt-201',
        paymentStatus: 'free',
        attendanceStatus: 'checked_in',
        registeredAt: '2026-12-01T19:00:00Z',
        checkedInAt: '2026-12-04T09:30:00Z'
      }
    ];

    const certificates = [
      {
        id: 'cert-1',
        eventId: 'evt-101',
        registrationId: 'reg-1',
        certNumber: 'EC/FTI/2026/001',
        recipientName: 'Nadia Putri',
        eventName: 'Campus Tech Summit 2026: AI & Future Careers',
        organizerName: 'BEM Fakultas Teknologi Informasi',
        templateId: 'modern-purple',
        customTemplateUrl: null,
        signatoryName: 'Raka Pratama',
        signatoryTitle: 'Ketua BEM FTI',
        nameX: 50,
        nameY: 50,
        fontSize: 44,
        textColor: '#0F172A',
        issuedAt: '2026-12-04T09:05:00Z'
      },
      {
        id: 'cert-2',
        eventId: 'evt-201',
        registrationId: 'reg-10',
        certNumber: 'EC/HIMASI/2026/014',
        recipientName: 'Nadia Putri',
        eventName: 'Product Management 101: From Idea to MVP',
        organizerName: 'HIMA Sistem Informasi',
        templateId: 'classic-gold',
        customTemplateUrl: null,
        signatoryName: 'Sinta Maharani',
        signatoryTitle: 'Ketua HIMA SI',
        nameX: 50,
        nameY: 50,
        fontSize: 44,
        textColor: '#0F172A',
        issuedAt: '2026-12-04T09:40:00Z'
      }
    ];

    const transactions = [
      {
        id: 'trx-101',
        orgId: 'org-1',
        userId: 'usr-org-1',
        type: 'subscription',
        description: 'Langganan Paket Pro (Bulanan) — BEM FTI',
        plan: 'pro',
        amount: 49000,
        method: 'QRIS (Simulasi)',
        status: 'completed',
        createdAt: '2026-11-01T10:00:00Z'
      },
      {
        id: 'trx-102',
        orgId: 'org-2',
        userId: 'usr-org-2',
        type: 'subscription',
        description: 'Langganan Paket Business (Bulanan) — HIMA SI',
        plan: 'business',
        amount: 99000,
        method: 'Virtual Account BCA (Simulasi)',
        status: 'completed',
        createdAt: '2026-11-08T11:30:00Z'
      },
      {
        id: 'trx-103',
        orgId: 'org-1',
        userId: 'usr-org-1',
        type: 'subscription',
        description: 'Perpanjangan Paket Pro — BEM FTI',
        plan: 'pro',
        amount: 49000,
        method: 'QRIS (Simulasi)',
        status: 'completed',
        createdAt: '2026-12-01T10:05:00Z'
      },
      {
        id: 'trx-104',
        orgId: 'org-1',
        userId: 'usr-part-1',
        type: 'ticket',
        description: 'Tiket UI/UX Design Sprint & Figma Bootcamp (Nadia Putri)',
        plan: null,
        amount: 25000,
        method: 'GoPay (Simulasi)',
        status: 'completed',
        createdAt: '2026-12-02T16:46:00Z'
      }
    ];

    const activities = [
      {
        id: 'act-1',
        orgId: 'org-1',
        text: 'Tiara Kusuma melakukan check-in QR pada Campus Tech Summit 2026',
        type: 'checkin',
        createdAt: '2026-12-04T09:02:00Z'
      },
      {
        id: 'act-2',
        orgId: 'org-1',
        text: 'E-Certificate EC/FTI/2026/001 diterbitkan untuk Nadia Putri',
        type: 'certificate',
        createdAt: '2026-12-04T09:05:00Z'
      },
      {
        id: 'act-3',
        orgId: 'org-1',
        text: 'Bagas Adi Nugroho mendaftar pada Hackathon Inovasi Kampus 48 Jam',
        type: 'registration',
        createdAt: '2026-12-03T20:00:00Z'
      },
      {
        id: 'act-4',
        orgId: 'org-1',
        text: 'Clara Salsabila menyelesaikan pembayaran tiket UI/UX Design Sprint',
        type: 'payment',
        createdAt: '2026-12-03T11:22:00Z'
      }
    ];

    return {
      users,
      organizations,
      events,
      registrations,
      certificates,
      transactions,
      activities,
      aiHistory: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.events)) {
          return parsed;
        }
      }
    } catch (e) {
      // Fallback to fresh seed
    }
    const seeded = createSeedData();
    save(seeded);
    return seeded;
  }

  function save(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('LocalStorage quota warning:', e);
    }
  }

  function resetDemo() {
    const seeded = createSeedData();
    save(seeded);
    localStorage.removeItem(SESSION_KEY);
    return seeded;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const { userId } = JSON.parse(raw);
      const db = load();
      return db.users.find((u) => u.id === userId && u.status === 'active') || null;
    } catch (e) {
      return null;
    }
  }

  function setSession(userId) {
    if (!userId) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, loggedInAt: new Date().toISOString() }));
    }
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function getOrgById(db, orgId) {
    return db.organizations.find((o) => o.id === orgId) || null;
  }

  function getEventRegistrations(db, eventId) {
    return db.registrations.filter((r) => r.eventId === eventId);
  }

  function addActivity(db, orgId, text, type = 'info') {
    db.activities.unshift({
      id: uid('act'),
      orgId,
      text,
      type,
      createdAt: new Date().toISOString()
    });
    if (db.activities.length > 60) db.activities.length = 60;
  }

  function exportCSV(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = String(val === null || val === undefined ? '' : val);
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCell).join(',')]
        .concat(rows.map((r) => r.map(escapeCell).join(',')))
        .join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  return {
    PLANS,
    CATEGORIES,
    makeSvgPoster,
    load,
    save,
    resetDemo,
    getSession,
    setSession,
    uid,
    getOrgById,
    getEventRegistrations,
    addActivity,
    exportCSV
  };
})();
