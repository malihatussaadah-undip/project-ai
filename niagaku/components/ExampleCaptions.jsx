"use client";

import { useState } from "react";
import { CONTOH_INPUT, CONTOH_CAPTIONS } from "@/lib/captions";
import { Icon } from "./Icons";
import CopyButton from "./CopyButton";

function formatHargaContoh(harga) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(harga));
}

export default function ExampleCaptions() {
  const captions = CONTOH_CAPTIONS;
  const [aktif, setAktif] = useState("instagram");
  const terpilih = captions.find((item) => item.id === aktif) || captions[0];

  return (
    <div className="example-wrap">
      <aside className="example-product">
        <span className="eyebrow">Contoh produk</span>
        <div className="mini-product">
          <span className="mini-product-mark" aria-hidden="true">
            KT
          </span>
          <div>
            <strong>Keripik Tempe Bu Sri</strong>
            <span>Makanan ringan · rumahan</span>
          </div>
        </div>

        <dl className="mini-detail">
          <div>
            <dt>Harga</dt>
            <dd>{formatHargaContoh(CONTOH_INPUT.harga)}</dd>
          </div>
          <div>
            <dt>Target pembeli</dt>
            <dd>Anak kos & pekerja kantoran</dd>
          </div>
          <div>
            <dt>Gaya bahasa</dt>
            <dd>Santai</dd>
          </div>
        </dl>

        <p className="example-note">
          <Icon name="sparkles" size={16} />
          Contoh caption yang dihasilkan dari data produk di samping.
        </p>
      </aside>

      <div className="example-preview">
        <div className="example-tabs" role="tablist" aria-label="Pilih contoh platform">
          {captions.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aktif === item.id}
              className={`example-tab${aktif === item.id ? " is-active" : ""}`}
              onClick={() => setAktif(item.id)}
            >
              <Icon name={item.icon} size={17} />
              {item.platform}
            </button>
          ))}
        </div>

        <article className="caption-card caption-card--preview">
          <div className="caption-card-head">
            <span className={`platform platform--${terpilih.id}`}>
              <span className="platform-icon">
                <Icon name={terpilih.icon} size={16} />
              </span>
              {terpilih.platform}
            </span>
            <span className="ready-chip">
              <span className="dot" aria-hidden="true" />
              Siap tempel
            </span>
          </div>
          <p className="caption-text">{terpilih.text}</p>
          <div className="caption-card-foot">
            <span className="caption-count">
              {terpilih.text.length} karakter
            </span>
            <CopyButton text={terpilih.text} />
          </div>
        </article>

        <p className="example-foot">
          Hasil asli bisa kamu salin, edit, lalu tempel di Instagram, WhatsApp,
          atau TikTok.
        </p>
      </div>
    </div>
  );
}
