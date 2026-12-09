import Link from "next/link";
import Brief from "../components/market-brief";
import Logo from "../components/logo";
export default function BriefPage(){return <main className="page-content"><nav className="block-heading" aria-label="Main navigation"><Link href="/" aria-label="Moneta home"><Logo /></Link><Link href="/overview">Your workspace →</Link></nav><Brief /><footer className="product-next"><span>Bring the market back to your own money.</span><Link href="/overview">Open your workspace →</Link></footer></main>;}
