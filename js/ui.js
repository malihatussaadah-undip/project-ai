window.Eventify = window.Eventify || {};

window.Eventify.UI = (function () {
  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatIDR(amount) {
    const n = Number(amount) || 0;
    if (n === 0) return 'Gratis';
    return 'Rp' + n.toLocaleString('id-ID');
  }

  function formatMoney(amount) {
    const n = Number(amount) || 0;
    return 'Rp' + n.toLocaleString('id-ID');
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoStr;
    }
  }

  function initials(name) {
    return String(name || 'EC')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase();
  }

  function toast(message, type = 'info') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon =
      type === 'success'
        ? Eventify.Icons.checkCircle
        : type === 'error'
        ? Eventify.Icons.x
        : Eventify.Icons.sparkles;
    const color =
      type === 'success'
        ? 'var(--success)'
        : type === 'error'
        ? 'var(--danger)'
        : type === 'warning'
        ? 'var(--warning)'
        : 'var(--primary)';
    el.innerHTML = `
      <span style="color:${color};width:18px;height:18px;flex-shrink:0;margin-top:1px">${icon}</span>
      <div class="flex-1 text-sm" style="color:var(--text-main)">${esc(message)}</div>
    `;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount = null }) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="active-modal-backdrop">
        <div class="modal-panel ${size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3 style="font-size:1.08rem;font-weight:600">${esc(title)}</h3>
            <button type="button" class="icon-btn" id="modal-close-btn" aria-label="Tutup">${Eventify.Icons.x}</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
    const backdrop = document.getElementById('active-modal-backdrop');
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    if (typeof onMount === 'function') {
      onMount(backdrop);
    }
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function confirmDialog({ title, message, confirmLabel = 'Ya, Lanjutkan', danger = false, onConfirm }) {
    openModal({
      title,
      bodyHtml: `<p class="text-secondary text-sm">${esc(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-outline" id="confirm-cancel">Batal</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${esc(confirmLabel)}</button>
      `,
      onMount: () => {
        document.getElementById('confirm-cancel').addEventListener('click', closeModal);
        document.getElementById('confirm-ok').addEventListener('click', () => {
          closeModal();
          onConfirm();
        });
      }
    });
  }

  /**
   * Renders a high-resolution E-Certificate onto a 1200x850 Canvas.
   * Supports built-in templates ('modern-purple', 'classic-gold', 'minimal-slate')
   * or a user-uploaded custom template image.
   */
  function drawCertificateCanvas(canvas, config, onDone) {
    if (!canvas) return;
    const W = 1200;
    const H = 850;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const {
      templateId = 'modern-purple',
      customTemplateUrl = null,
      recipientName = 'Nadia Putri',
      eventName = 'Campus Tech Summit 2026',
      organizerName = 'BEM Fakultas Teknologi Informasi',
      signatoryName = 'Raka Pratama',
      signatoryTitle = 'Ketua Pelaksana',
      certNumber = 'EC/2026/001',
      issuedDate = '4 Des 2026',
      nameX = 50,
      nameY = 50,
      fontSize = 46,
      textColor = '#0F172A'
    } = config;

    function renderOverlays() {
      const cx = (W * Number(nameX)) / 100;
      const cy = (H * Number(nameY)) / 100;

      if (!customTemplateUrl) {
        // Built-in structured header & body text
        ctx.textAlign = 'center';
        ctx.fillStyle = templateId === 'classic-gold' ? '#92400E' : '#6C4CE3';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.fillText(String(organizerName).toUpperCase(), W / 2, 130);

        ctx.fillStyle = '#0F172A';
        ctx.font = '700 46px Poppins, Inter, sans-serif';
        ctx.fillText('CERTIFICATE OF PARTICIPATION', W / 2, 200);

        ctx.fillStyle = '#64748B';
        ctx.font = '400 20px Inter, sans-serif';
        ctx.fillText('Diberikan sebagai bentuk apresiasi kepada:', W / 2, 275);

        // Subtitle below participant name
        ctx.fillStyle = '#475569';
        ctx.font = '400 20px Inter, sans-serif';
        ctx.fillText('Atas partisipasi aktif sebagai Peserta dalam kegiatan:', W / 2, cy + 72);

        ctx.fillStyle = '#0F172A';
        ctx.font = '600 28px Poppins, Inter, sans-serif';
        ctx.fillText(eventName, W / 2, cy + 118);

        ctx.fillStyle = '#64748B';
        ctx.font = '400 17px Inter, sans-serif';
        ctx.fillText(`Diterbitkan pada ${issuedDate}  •  No. Sertifikat: ${certNumber}`, W / 2, cy + 160);

        // Signatory block
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 130, 715);
        ctx.lineTo(W / 2 + 130, 715);
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = '600 20px Inter, sans-serif';
        ctx.fillText(signatoryName, W / 2, 745);
        ctx.fillStyle = '#64748B';
        ctx.font = '400 16px Inter, sans-serif';
        ctx.fillText(signatoryTitle, W / 2, 770);
      }

      // Draw Participant Name at exact configured X/Y
      ctx.textAlign = 'center';
      ctx.fillStyle = textColor || '#0F172A';
      ctx.font = `700 ${Number(fontSize) || 46}px Poppins, Inter, sans-serif`;
      ctx.fillText(recipientName, cx, cy);

      if (!customTemplateUrl) {
        ctx.strokeStyle = templateId === 'classic-gold' ? '#D97706' : '#6C4CE3';
        ctx.lineWidth = 2;
        const nameW = Math.min(540, Math.max(240, ctx.measureText(recipientName).width + 48));
        ctx.beginPath();
        ctx.moveTo(cx - nameW / 2, cy + 18);
        ctx.lineTo(cx + nameW / 2, cy + 18);
        ctx.stroke();
      }

      if (typeof onDone === 'function') onDone();
    }

    if (customTemplateUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(img, 0, 0, W, H);
        renderOverlays();
      };
      img.onerror = () => {
        drawBuiltinBackground();
        renderOverlays();
      };
      img.src = customTemplateUrl;
      return;
    }

    function drawBuiltinBackground() {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      if (templateId === 'modern-purple') {
        ctx.fillStyle = '#F1EDFF';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(36, 36, W - 72, H - 72);
        ctx.strokeStyle = '#6C4CE3';
        ctx.lineWidth = 3;
        ctx.strokeRect(36, 36, W - 72, H - 72);
        // Corner accents
        ctx.fillStyle = '#6C4CE3';
        ctx.fillRect(36, 36, 180, 10);
        ctx.fillRect(W - 216, H - 46, 180, 10);
      } else if (templateId === 'classic-gold') {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 6;
        ctx.strokeRect(32, 32, W - 64, H - 64);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(46, 46, W - 92, H - 92);
      } else {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(42, 42, W - 84, H - 84);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.strokeRect(42, 42, W - 84, H - 84);
      }
    }

    drawBuiltinBackground();
    renderOverlays();
  }

  return {
    esc,
    formatIDR,
    formatMoney,
    formatDate,
    formatDateTime,
    initials,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    drawCertificateCanvas
  };
})();
