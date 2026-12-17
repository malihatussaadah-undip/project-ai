window.Eventify = window.Eventify || {};

window.Eventify.PDF = (function () {
  function base64ToUint8Array(base64) {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function concatUint8Arrays(arrays) {
    let total = 0;
    for (const a of arrays) total += a.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      out.set(a, offset);
      offset += a.length;
    }
    return out;
  }

  function strBytes(str) {
    const arr = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xff;
    return arr;
  }

  /**
   * Generates a valid single-page PDF 1.4 binary Blob embedding the canvas as a high-res JPEG.
   * Supports landscape (certificates) or portrait (tickets).
   */
  function canvasToPdfBlob(canvas) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64 = dataUrl.split(',')[1];
    const imgBytes = base64ToUint8Array(base64);

    // Page dimensions in PDF points (72 pt = 1 inch)
    const isLandscape = canvas.width >= canvas.height;
    const pageW = isLandscape ? 841.89 : 595.28; // A4
    const pageH = isLandscape ? 595.28 : 841.89;

    // Fit image inside page preserving aspect ratio
    const imgAspect = canvas.width / canvas.height;
    const pageAspect = pageW / pageH;
    let drawW = pageW;
    let drawH = pageH;
    let offsetX = 0;
    let offsetY = 0;
    if (imgAspect > pageAspect) {
      drawH = pageW / imgAspect;
      offsetY = (pageH - drawH) / 2;
    } else {
      drawW = pageH * imgAspect;
      offsetX = (pageW - drawW) / 2;
    }

    const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;

    const parts = [];
    const offsets = [0]; // object 0 is free
    let byteLen = 0;

    function push(bytes) {
      parts.push(bytes);
      byteLen += bytes.length;
    }

    function startObj(id) {
      offsets[id] = byteLen;
      push(strBytes(`${id} 0 obj\n`));
    }

    push(strBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));

    // 1: Catalog
    startObj(1);
    push(strBytes('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));

    // 2: Pages
    startObj(2);
    push(strBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'));

    // 3: Page
    startObj(3);
    push(
      strBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
      )
    );

    // 4: Image XObject
    startObj(4);
    push(
      strBytes(
        `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
      )
    );
    push(imgBytes);
    push(strBytes('\nendstream\nendobj\n'));

    // 5: Content Stream
    startObj(5);
    push(strBytes(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`));

    // xref
    const xrefOffset = byteLen;
    let xref = `xref\n0 6\n0000000000 65535 f \n`;
    for (let i = 1; i <= 5; i++) {
      xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    xref += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    push(strBytes(xref));

    const finalBytes = concatUint8Arrays(parts);
    return new Blob([finalBytes], { type: 'application/pdf' });
  }

  function downloadCanvasAsPDF(canvas, filename) {
    const blob = canvasToPdfBlob(canvas);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function downloadCanvasAsPNG(canvas, filename) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return { canvasToPdfBlob, downloadCanvasAsPDF, downloadCanvasAsPNG };
})();
