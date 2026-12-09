import Link from "next/link";
import Logo, { LogoMark } from "./components/logo";
import styles from "./landing.module.css";

export default function Home() {
  return <main className={styles.landing}>
    <nav className={styles.nav} aria-label="Main navigation">
      <Link href="/" aria-label="Moneta home"><Logo /></Link>
      <div><Link href="/brief">Read the brief</Link><Link href="/auth">Sign in</Link><Link className="primary-button" href="/auth">Create account ↗</Link></div>
    </nav>
    <section className={styles.hero}>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>YOUR MONEY. A CLEARER PICTURE.</p>
        <h1>Know what you own.<br /><span>See what comes next.</span></h1>
        <p>Bring your wallets, market insights and everyday money questions into one private workspace. Less searching. More understanding.</p>
        <div className={styles.actions}><Link className="primary-button" href="/auth">Create your workspace ↗</Link><a href="#how-it-works">Take a closer look ↓</a></div>
        <small>Your funds stay in your wallet. Always.</small>
      </div>
      <div className={styles.visual} aria-label="Your private financial workspace">
        <div className={styles.mark}><LogoMark /></div>
        <p>A PLACE FOR THE BIG PICTURE</p><h2>Everything connected.<br /><span>Everything in perspective.</span></h2>
        <div className={styles.tiles}><span>01 <strong>Your wallets</strong><small>One clear view</small></span><span>02 <strong>The market</strong><small>Context that matters</small></span><span>03 <strong>Your copilot</strong><small>Answers you can follow</small></span></div>
      </div>
    </section>
    <section id="how-it-works" className={styles.steps}>
      <div><span>01 / MAKE IT YOURS</span><h2>A workspace of your own.</h2><p>Create an account, choose personal or business, and set your reporting currency.</p></div>
      <div><span>02 / BRING IT TOGETHER</span><h2>Your wallets, in one place.</h2><p>Add public wallet addresses to understand holdings and activity without moving your funds.</p></div>
      <div><span>03 / FIND YOUR ANSWERS</span><h2>Ask a better question.</h2><p>Explore the market and talk through your finances with Moneta, on the web or Telegram.</p></div>
    </section>
    <footer className={styles.footer}><Logo /><span>A little more clarity. Every day.</span><Link href="/auth">Get started ↗</Link></footer>
  </main>;
}
