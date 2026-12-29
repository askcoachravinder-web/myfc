import Link from "next/link";
import { TokenSvg } from "@/components/TokenSvg";

export default function Home() {
  return (
    <main className="screen on">
      <div className="hero">
        <div>
          <small style={{ fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--accent)" }}>
            Family &amp; Systemic Constellations, online
          </small>
          <h1>
            See the system.
            <br />
            <em>Move what matters.</em>
          </h1>
          <p>
            MyFC is a calm constellation board for facilitators working over Zoom or Meet.
            Place representatives, turn them, step into their view — then send your client a
            summary that tells the story of the session.
          </p>
          <div className="cta-row">
            <Link href="/room">
              <button className="primary">Try the board →</button>
            </Link>
            <Link href="/dashboard">
              <button>Your rooms</button>
            </Link>
          </div>
          <p>
            <small>Free trial session · No card required · Clients need no account</small>
          </p>
        </div>
        <div className="miniboard" aria-hidden="true">
          <div style={{ position: "absolute", left: "30%", top: "42%", transform: "translate(-50%,-50%) rotate(40deg)", width: 52, height: 52 }}>
            <TokenSvg kind="person" color="#7FD08A" />
          </div>
          <div style={{ position: "absolute", left: "68%", top: "48%", transform: "translate(-50%,-50%) rotate(-70deg)", width: 52, height: 52 }}>
            <TokenSvg kind="child" color="#2456C8" />
          </div>
          <div style={{ position: "absolute", left: "82%", top: "30%", width: 48, height: 48 }}>
            <TokenSvg kind="object" color="#D93A2B" />
          </div>
          <div className="boardtext" style={{ left: "38%", top: "58%" }}>
            “I can finally look at her.”
          </div>
          <div className="note">
            Snapshot saved · <b>“Resolution”</b> — export ready
          </div>
        </div>
      </div>

      <div className="steps">
        <div className="step">
          <b className="n">1</b>
          <h3 className="serif">Set up in minutes</h3>
          <p>Start blank or from a template. Preparation time never counts against your session.</p>
        </div>
        <div className="step">
          <b className="n">2</b>
          <h3 className="serif">Facilitate over any video call</h3>
          <p>You hold the board and share your screen. Drag, turn and resize representatives exactly as you would in the room — near, far, facing, turned away.</p>
        </div>
        <div className="step">
          <b className="n">3</b>
          <h3 className="serif">Keep the story</h3>
          <p>Named snapshots, a movement log and a client summary page — so next session starts where this one resolved, not from scratch.</p>
        </div>
      </div>

      <h2 className="serif" style={{ fontSize: 32 }}>
        Simple pricing — board tools on every plan
      </h2>
      <div className="pricing">
        <div className="plan">
          <h3 className="serif">Free trial</h3>
          <div className="price">$0</div>
          <p>
            <small>2 × 40-minute sessions</small>
          </p>
          <ul>
            <li>Full board tools</li>
            <li>Export diagram &amp; notes</li>
          </ul>
          <Link href="/room">
            <button style={{ width: "100%" }}>Start free</button>
          </Link>
        </div>
        <div className="plan">
          <h3 className="serif">Wallet</h3>
          <div className="price">$5</div>
          <p>
            <small>top-up · pay per minute used</small>
          </p>
          <ul>
            <li>Everything in Free</li>
            <li>Charged for actual minutes — no wasted blocks</li>
            <li>Balance never expires · session never stops mid-work</li>
          </ul>
          <Link href="/login">
            <button style={{ width: "100%" }}>Top up wallet</button>
          </Link>
        </div>
        <div className="plan pop">
          <span className="badge">Most popular</span>
          <h3 className="serif">Pro</h3>
          <div className="price">$7</div>
          <p>
            <small>per month, cancel anytime</small>
          </p>
          <ul>
            <li>
              <b>Unlimited session time</b>
            </li>
            <li>All templates &amp; priority support</li>
            <li>Unlimited snapshots &amp; summaries</li>
          </ul>
          <Link href="/login">
            <button className="primary" style={{ width: "100%" }}>
              Go Pro
            </button>
          </Link>
        </div>
      </div>
      <p>
        <small>Plans differ by session time only — the board is never held back.</small>
      </p>
    </main>
  );
}
