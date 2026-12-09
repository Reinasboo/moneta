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
        <p className={styles.eyebrow}>SOLANA MARKETS, MEASURED FROM THE PARTICIPANT SIDE.</p>
        <h1>See who benefited.<br /><span>And who carried the downside.</span></h1>
        <p>Trace observed addresses through a bounded pool-trade sample: when they entered, what they sold, what remains, and what cannot be known. Addresses are not people; missing history stays visible.</p>
        <div className={styles.actions}><Link className="primary-button" href="/brief">Explore participant outcomes ↗</Link><a href="#how-it-works">How the evidence works ↓</a></div>
        <small>Measured records, explicit coverage, no invented attribution.</small>
      </div>
      <div className={styles.visual} aria-label="Your private financial workspace">
        <div className={styles.mark}><LogoMark /></div>
        <p>A RECONSTRUCTION OF OBSERVED OUTCOMES</p><h2>The chart is shared.<br /><span>The outcomes are not.</span></h2>
        <div className={styles.tiles}><span>01 <strong>Entry cohorts</strong><small>Earlier to later</small></span><span>02 <strong>Observed swaps</strong><small>Inspectable evidence</small></span><span>03 <strong>Unknown basis</strong><small>Never disguised as zero</small></span></div>
      </div>
    </section>
    <section id="how-it-works" className={styles.steps}>
      <div><span>01 / CHOOSE A MARKET</span><h2>Start with a trending pool.</h2><p>Use a live Solana pool observation as the identity and market context for the analysis.</p></div>
      <div><span>02 / FOLLOW THE SAMPLE</span><h2>Compare observed entrants.</h2><p>Move through returned swaps and compare earlier, middle, and later first-observed buyers, holders, and exits.</p></div>
      <div><span>03 / INSPECT THE CALCULATION</span><h2>See the evidence and gaps.</h2><p>Review public transaction records and FIFO-matched outcomes. Prior acquisitions, other pools, fees, and linked addresses remain explicit limitations.</p></div>
    </section>
    <footer className={styles.footer}><Logo /><span>Evidence first. Unknowns stay unknown.</span><Link href="/brief">Explore outcomes ↗</Link></footer>
  </main>;
}
