import type { ReactNode } from "react";
import BackButton from "./BackButton";

/** The sculpture band at the top of an app page: back button, eyebrow, title and intro, plus optional content below. */
export default function PageBand({
  back,
  eyebrow,
  title,
  sub,
  children,
}: {
  back?: string;
  eyebrow: string;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="band">
      <div className="wrap band-inner">
        <div className="band-head">
          {back && <BackButton fallback={back} />}
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="page-title">{title}</h1>
          {sub && <p className="page-sub">{sub}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
