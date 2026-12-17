import Link from "next/link";
import { PLANS, formatRupiah } from "@/lib/plans";
import { Icon } from "./Icons";

export default function PricingCards({ sumber = "landing" }) {
  return (
    <div className="pricing-grid">
      {Object.values(PLANS).map((plan) => (
        <article
          key={plan.id}
          className={`price-card${plan.highlight ? " price-card--highlight" : ""}`}
        >
          {plan.highlight && <span className="plan-ribbon">Paling pas</span>}
          <div className="price-head">
            <span className={`plan-tag${plan.highlight ? " plan-tag--yellow" : ""}`}>
              {plan.name}
            </span>
            <h3>
              {plan.price === 0 ? (
                "Rp0"
              ) : (
                <>
                  {formatRupiah(plan.price)}
                  <span className="price-suffix"> / sekali bayar</span>
                </>
              )}
            </h3>
            <p>{plan.tagline}</p>
          </div>

          <div className="quota-box">
            <strong>{plan.quota}×</strong>
            <span>
              generate
              <br />
              <small>3 caption tiap generate</small>
            </span>
          </div>

          <ul className="price-list">
            {plan.features.map((fitur) => (
              <li key={fitur}>
                <Icon name="check" size={18} />
                <span>{fitur}</span>
              </li>
            ))}
          </ul>

          {plan.id === "free" ? (
            <Link href="/daftar" className="btn btn--secondary btn--block">
              {plan.cta}
              <Icon name="arrow-right" size={18} />
            </Link>
          ) : (
            <Link
              href={`/pembayaran?paket=${plan.id}&dari=${sumber}`}
              className="btn btn--primary btn--block"
            >
              {plan.cta}
              <Icon name="arrow-right" size={18} />
            </Link>
          )}

          <p className="price-footnote">
            {plan.id === "free"
              ? "Tanpa kartu kredit. Langsung bisa dipakai."
              : "Sekali bayar. Bukan langganan bulanan."}
          </p>
        </article>
      ))}
    </div>
  );
}
