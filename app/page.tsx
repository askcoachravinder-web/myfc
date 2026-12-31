import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Brand } from "@/components/home/Brand";
import { HomeBoard } from "@/components/home/HomeBoard";
import { HomeIcon, type HomeIconName } from "@/components/home/HomeIcon";
import { HomeNav } from "@/components/home/HomeNav";
import { WaitlistForm } from "@/components/home/WaitlistForm";
import s from "@/components/home/home.module.css";

const DESCRIPTION =
  "A calm constellation board for facilitators working online. Place representatives, turn them, step into their view, and send your client the story of the session.";

export const metadata: Metadata = {
  metadataBase: new URL("https://myfc.work"),
  title: "MyFC: Systemic Constellations online",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: "MyFC: Systemic Constellations online", description: DESCRIPTION, url: "/", siteName: "MyFC", type: "website" },
};
export const viewport: Viewport = { themeColor: "#eef1f7" };

const STEPS: { icon: HomeIconName; title: string; text: string }[] = [
  { icon: "pieces", title: "Set up in minutes", text: "Name the session, write the intention and place the first representatives. The clock starts only when you start the session." },
  { icon: "call", title: "Facilitate like you’re in the room", text: "You hold the board and share your screen over any video call. Drag, turn and resize representatives the way you would in person: near, far, facing, turned away." },
  { icon: "story", title: "Keep the story", text: "Take a snapshot at each step. When you close, one link gives your client the final picture, the movements and your closing words." },
];

const FEATURES: { icon: HomeIconName; tone: string; title: string; text: string }[] = [
  { icon: "pieces", tone: s.teal, title: "More than people", text: "Pieces come in four groups: People, Things, Lines and Feelings. Add your own words, pictures and drawings too." },
  { icon: "camera", tone: s.rose, title: "Named snapshots", text: "Freeze a moment and name it “Resolution” or “The look”. Go back to it whenever the work asks." },
  { icon: "list", tone: s.violet, title: "Movements, written out", text: "MyFC compares your snapshots and lists what changed: who came closer, who turned, who joined." },
];
const WIDE: typeof FEATURES = [
  { icon: "link", tone: s.sky, title: "Client summary page", text: "One link instead of a folder of screenshots. Your client opens it without an account, and your private notes stay private." },
  { icon: "save", tone: s.teal, title: "Print or save as PDF", text: "Keep the final board and the story of the session for your records, for supervision, or for your client." },
];

const PLANS = [
  { name: "Free trial", who: "For a first feel of the room", points: ["Two 40-minute sessions", "Full board tools", "Client summary, print and PDF"] },
  { name: "Wallet", who: "Pay per minute, as you facilitate", points: ["Charged for actual minutes only", "Full board tools", "Balance never expires", "A session never stops mid-work"] },
  { name: "Pro", who: "For the working facilitator", points: ["Unlimited session time", "Full board tools", "Priority support"] },
];

const Card = ({ f, className }: { f: (typeof FEATURES)[number]; className: string }) => (
  <article className={`${s.glass} ${s.card} ${className}`}>
    <span className={`${s.ico} ${f.tone}`}><HomeIcon n={f.icon} size={20} /></span>
    <h3>{f.title}</h3>
    <p>{f.text}</p>
  </article>
);

const Mini = ({ name, c1, c2, turn, size }: { name: string; c1: string; c2: string; turn: number; size: number }) => (
  <span className={s.mini}>
    <i style={{ width: size, height: size, background: `radial-gradient(circle at 34% 30%,${c1},${c2} 74%)`, transform: `rotate(${turn}deg)` }} />
    {name}
  </span>
);

export default function Home() {
  return (
    <div className={s.home} id="top">
      <a className={s.skip} href="#main">Skip to content</a>
      <HomeNav />
      <main id="main">
        <header className={`${s.wrap} ${s.hero}`}>
          <div>
            <h1>The room is <span className={s.grad}>wherever you are.</span></h1>
            <p className={s.sub}>
              MyFC is a calm constellation board for facilitators working online.{" "}
              <b>Place representatives, turn them toward or away, step into their view.</b>{" "}
              When the work lands, your client goes home with the story, not just a memory.
            </p>
            <div className={s.ctas}>
              <Link className={`${s.btn} ${s.primary}`} href="/room">Open the full board <HomeIcon n="arrow" /></Link>
              <a className={`${s.btn} ${s.ghost}`} href="#how">See how it works</a>
            </div>
            <ul className={s.trust}>
              {["Clients need no account", "Works with Zoom and Meet", "Prep time never counts"].map((t) => (
                <li key={t}><HomeIcon n="check" size={16} />{t}</li>
              ))}
            </ul>
          </div>
          <HomeBoard />
        </header>

        <section className={s.wrap} id="how">
          <div className={s.head}>
            <h2>Set up light. Work&nbsp;deep.<br /><span className={s.grad}>Keep the story.</span></h2>
            <p>From the first placement to what your client takes home.</p>
          </div>
          <ol className={s.steps}>
            {STEPS.map((x) => (
              <li key={x.title}>
                <span className={`${s.ico} ${s.violet}`}><HomeIcon n={x.icon} size={24} /></span>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={s.wrap} id="features">
          <div className={s.head}>
            <h2>One board, every tool. Nothing held back.</h2>
            <p>The full board comes with every session. That’s a promise, not a tier.</p>
          </div>
          <div className={s.bento}>
            <article className={`${s.glass} ${s.card} ${s.w4}`}>
              <span className={`${s.ico} ${s.violet}`}><HomeIcon n="place" size={20} /></span>
              <h3>Place, turn and resize representatives</h3>
              <p>Distance, direction and size carry meaning. Arrange them the way they are felt, and watch the system change as the story unfolds.</p>
              <div className={s.minis} aria-hidden="true">
                <Mini name="Mother" c1="#fecdd3" c2="#e11d48" turn={90} size={54} />
                <hr />
                <Mini name="You" c1="#ddd6fe" c2="#7c3aed" turn={270} size={38} />
                <hr />
                <Mini name="Father" c1="#bae6fd" c2="#0284c7" turn={270} size={54} />
              </div>
            </article>
            <article className={`${s.glass} ${s.card} ${s.w2}`}>
              <span className={`${s.ico} ${s.sky}`}><HomeIcon n="call" size={20} /></span>
              <h3>Works over any call</h3>
              <p>You share your screen and your client simply watches. Client view hides everything except the board.</p>
              <ul className={s.calls}>{["Zoom", "Meet", "Teams", "Whereby"].map((c) => <li key={c}>{c}</li>)}</ul>
            </article>
            {FEATURES.map((f) => <Card key={f.title} f={f} className={s.w2} />)}
            {WIDE.map((f) => <Card key={f.title} f={f} className={s.w3} />)}
          </div>
        </section>

        <section className={`${s.wrap} ${s.quote}`} aria-label="What a session can open">
          <p className={s.line}>“I can finally look at her.”</p>
          <p>The kind of sentence a session can end on. The board helps you both remember how you got there.</p>
        </section>

        <section className={s.wrap} id="pricing">
          <div className={`${s.head} ${s.center}`}>
            <h2>Pricing is <span className={s.grad}>coming soon</span></h2>
            <p>Plans will differ by session time only, <b>never by tools.</b></p>
          </div>
          <div className={s.plans}>
            {PLANS.map((p) => (
              <article className={`${s.glass} ${s.plan}`} key={p.name}>
                <h3>{p.name}</h3>
                <p>{p.who}</p>
                <ul>{p.points.map((x) => <li key={x}><HomeIcon n="check" size={16} />{x}</li>)}</ul>
                <strong>Coming soon</strong>
              </article>
            ))}
          </div>
          <WaitlistForm />
        </section>
      </main>

      <footer className={s.footer}>
        <div className={s.wrap}>
          <Brand id="foot" />
          <span>See the system. Move what matters.</span>
          <nav aria-label="Footer">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link href="/room">Board</Link>
            <Link href="/login">Sign in</Link>
          </nav>
          <small>© 2027 MyFC</small>
        </div>
      </footer>
    </div>
  );
}
