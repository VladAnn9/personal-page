import Background from "@/components/Background";
import Cursor from "@/components/Cursor";
import EmailLink from "@/components/EmailLink";
import Portrait from "@/components/Portrait";
import ScrambleName from "@/components/ScrambleName";
import Signature from "@/components/Signature";

export default function Home() {
  return (
    <main className="card">
      <Background />
      <p className="meta corner corner--tl">
        Software engineer<span className="meta-sep"> / </span>solution architect
      </p>

      <div className="corner corner--tr">
        <nav aria-label="Contact">
          <EmailLink />
          <a
            className="link"
            href="https://www.linkedin.com/in/vladyslav-ovsiienko/"
            rel="me noopener"
            target="_blank"
          >
            LinkedIn
          </a>
          <a
            className="link"
            href="https://github.com/VladAnn9"
            rel="me noopener"
            target="_blank"
          >
            GitHub
          </a>
        </nav>
      </div>

      <dl className="dossier">
        <dt>Base</dt>
        <dd>Warsaw &middot; UTC+2</dd>
        <dt>Currently</dt>
        <dd>Solution Architect @ Alokai</dd>
        <dt>Focus</dt>
        <dd>Performant architecture &middot; web at scale</dd>
        <dt>Since</dt>
        <dd>2019</dd>
      </dl>

      <p className="avail">
        <span className="avail-dot" aria-hidden="true" />
        Open to interesting problems
      </p>

      <Portrait />

      <header className="corner corner--bl">
        <ScrambleName />
        <p className="tagline">I design and build web software at&nbsp;scale.</p>
      </header>

      <p className="year corner corner--br" aria-hidden="true">
        &uarr;&nbsp;2026
      </p>

      <Cursor />
      <Signature />
    </main>
  );
}
