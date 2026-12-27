"use client";

import { inCategory, suppliers } from "@/lib/catalogue";
import { assumptions, money, price, roughly, tradeNames, type Estimate } from "@/lib/estimate";
import { limits, type Choice } from "@/lib/plan";

interface Props {
  estimate: Estimate;
  choices: Choice[];
  diy: boolean;
  onDiy: (diy: boolean) => void;
  onChange: (choice: Choice) => void;
}

const percent = (n: number) => `${Math.round(n * 100)}%`;

export function Schedule({ estimate: e, choices, diy, onDiy, onChange }: Props) {
  if (e.materials.length === 0) return <p className="quiet">Choose at least one thing to change and its price will appear here.</p>;
  return (
    <>
      <ul className="lines">
        {e.materials.map((m) => {
          const choice = choices.find((c) => c.feature === m.feature)!;
          const id = `swap-${m.feature}`;
          return (
            <li key={m.feature}>
              <span className="swatch" style={{ background: m.product.colour }} aria-hidden="true" />
              <div className="line-main">
                <label htmlFor={id}>{m.featureName}</label>
                <select id={id} value={m.product.id} onChange={(ev) => onChange({ ...choice, product: ev.target.value })}>
                  {[...inCategory(m.product.category)]
                    .sort((a, b) => a.price - b.price)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}, {price(p.price)}
                        {p.sold.by === "m2" ? " per m²" : p.sold.by === "pack" ? " per pack" : ""}
                      </option>
                    ))}
                </select>
                <span className="print-only">{m.product.name}</span>
                <p className="quiet">
                  {m.product.sold.by === "each" ? (
                    <label className="count">
                      How many
                      <input
                        type="number"
                        min={limits.count[0]}
                        max={limits.count[1]}
                        value={choice.count}
                        onChange={(ev) => {
                          const n = Math.round(Number(ev.target.value));
                          if (n >= limits.count[0] && n <= limits.count[1]) onChange({ ...choice, count: n });
                        }}
                      />
                    </label>
                  ) : (
                    <span>{m.quantity}</span>
                  )}
                  <a href={m.product.url} target="_blank" rel="noreferrer">
                    See it at {suppliers[m.product.supplier].name}
                  </a>
                </p>
              </div>
              <span className="cost">{price(Math.round(m.cost * 100) / 100)}</span>
            </li>
          );
        })}
        {e.sundries > 0 && (
          <li>
            <span className="swatch swatch-none" aria-hidden="true" />
            <div className="line-main">
              <span>Sundries</span>
              <p className="quiet">Adhesive, grout, filler, underlay and trims, at {percent(assumptions.sundries)} of surface materials</p>
            </div>
            <span className="cost">{money(e.sundries)}</span>
          </li>
        )}
      </ul>

      <label className="check diy">
        <input type="checkbox" checked={diy} onChange={(ev) => onDiy(ev.target.checked)} />
        I&rsquo;ll do the work myself
      </label>
      {!diy && e.labour.length > 0 && (
        <table className="labour">
          <caption>Labour</caption>
          <tbody>
            {e.labour.map((l) => (
              <tr key={l.feature}>
                <th scope="row">
                  {l.job}
                  <span className="quiet">{tradeNames[l.trade]}</span>
                </th>
                <td>
                  {money(l.cost.low)} to {money(l.cost.high)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <dl className="totals">
        <div>
          <dt>Products and materials</dt>
          <dd>{roughly(e.materialsTotal)}</dd>
        </div>
        {!diy && (
          <div>
            <dt>Labour</dt>
            <dd>
              {roughly(e.labourTotal.low)} to {roughly(e.labourTotal.high)}
            </dd>
          </div>
        )}
        <div className="grand">
          <dt>Estimated total</dt>
          <dd>
            {roughly(e.total.low)} to {roughly(e.total.high)}
          </dd>
        </div>
      </dl>
      <p className="quiet small">
        A planning figure, not a quote. The top of the range adds {percent(assumptions.vat)} VAT on labour and {percent(assumptions.contingency)} for
        surprises. Delivery, repairs, plastering, moving pipes or wiring, and taking away old items are not included.
      </p>
    </>
  );
}
