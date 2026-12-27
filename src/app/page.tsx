import Link from "next/link";
import { BeforeAfter } from "@/components/BeforeAfter";
import { products, suppliers } from "@/lib/catalogue";
import { estimate, labourSources, price, roughly } from "@/lib/estimate";
import { sample, sampleBrief, samplePoints } from "@/lib/sample";

export default function Page() {
  const e = estimate(sampleBrief);
  const points = e.materials.map((m, i) => ({ label: i + 1, x: samplePoints[m.feature]![0], y: samplePoints[m.feature]![1] }));
  const dates = products.map((p) => p.checked).sort();
  const month = (d: string) => new Date(d).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  return (
    <main className="home">
      <div className="opening">
        <h1>Your room, redesigned and priced.</h1>
        <Link className="button primary" href="/studio">
          Start with a photo
        </Link>
      </div>

      <BeforeAfter before={sample.before} after={sample.after} width={sample.width} height={sample.height} start={30} points={points} />

      <div className="pitch">
        <div>
          <p>
            Upload a photo. The walls, windows and doors stay where they are, and everything new is a real product you can buy, with the cost of fitting it.
          </p>
        </div>
        <div>
          <h2>In this room</h2>
          <ol className="index">
            {e.materials.map((m) => (
              <li key={m.feature}>
                <a href={m.product.url} target="_blank" rel="noreferrer">
                  {m.product.name}
                </a>
                <span>{price(Math.round(m.cost * 100) / 100)}</span>
              </li>
            ))}
          </ol>
          <p className="index-total">
            <span>Everything, with sundries and fitting</span>
            <span>
              {roughly(e.total.low)} to {roughly(e.total.high)}
            </span>
          </p>
          <p className="quiet small">This sample room is a 3D render. Your own design is made by AI from your photo.</p>
        </div>
      </div>

      <footer>
        <p>
          Prices were read from the websites of {Object.values(suppliers).map((s) => s.name).join(", ").replace(/, ([^,]*)$/, " and $1")} between {month(dates[0]!)} and {month(dates.at(-1)!)}, and may have
          changed. We are not affiliated with these shops.
        </p>
        <p>
          Labour ranges come from published guides:{" "}
          {labourSources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && ", "}
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.name}
              </a>
            </span>
          ))}
          .
        </p>
      </footer>
    </main>
  );
}
