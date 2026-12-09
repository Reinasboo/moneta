import Link from "next/link";
import Logo, { LogoMark } from "./components/logo";
import styles from "./landing.module.css";

export default function Home() {
  return <main className={styles.landing}>
    <nav className={styles.nav} aria-label="Main navigation">
      <Link href="/" aria-label="Moneta home"><Logo /></Link>
      <div><Link href="/brief">Explore outcomes</Link><Link href="/auth">Sign in</Link><Link className="primary-button" href="/auth">Create account ↗</Link></div>
    </nav>
    <section className={styles.hero}>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>UNDERSTAND YOUR MONEY AND THE MARKET</p>
        <h1>Understand the move.<br /><span>Find your next question.</span></h1>
        <p>A price chart only tells part of the story. Moneta helps you explore the activity behind Solana markets, follow your wallets, and understand what the numbers mean.</p>
        <div className={styles.actions}><Link className="primary-button" href="/brief">Explore participant outcomes ↗</Link><a href="#how-it-works">How the evidence works ↓</a></div>
        <small>Explore public markets first. Create an account to bring your wallets together.</small>
      </div>
      <div className={styles.visual} aria-label="Your private financial workspace">
        <div className={styles.mark}><LogoMark /></div>
        <p>FROM MARKET ACTIVITY TO YOUR OWN WORKSPACE</p><h2>What changed?<br /><span>What does it mean for you?</span></h2>
        <div className={styles.tiles}><span>01 <strong>Entry cohorts</strong><small>Earlier to later</small></span><span>02 <strong>Observed swaps</strong><small>Inspectable evidence</small></span><span>03 <strong>Unknown basis</strong><small>Never disguised as zero</small></span></div>
      </div>
    </section>
    <section id="how-it-works" className={styles.steps}>
      <div><span>01 / CHOOSE A MARKET</span><h2>Start with a trending pool.</h2><p>Use a live Solana pool observation as the identity and market context for the analysis.</p></div>
      <div><span>02 / YOUR WORKSPACE</span><h2>Bring your wallets together.</h2><p>Track balances, review activity, and keep your records in one place. Choose a personal or business workspace to fit how you manage your money.</p><Link href="/auth">Create your workspace →</Link></div>
      <div><span>03 / ASK MONETA</span><h2>Ask the question in your head.</h2><p>Get help understanding your wallet activity and market data. Follow the evidence behind an answer and see where more history is needed.</p><Link href="/overview">Open your workspace →</Link></div>
    </section>
    <footer className={styles.footer}><Logo /><span>Evidence first. Unknowns stay unknown.</span><Link href="/brief">Explore outcomes ↗</Link></footer>
  </main>;
}
