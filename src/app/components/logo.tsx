import { MONETA_MARK_PATH } from "@/lib/brand";

export function LogoMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d={MONETA_MARK_PATH} fill="currentColor" />
      <path d={MONETA_MARK_PATH} transform="rotate(180 48 48)" fill="currentColor" />
    </svg>
  );
}

export default function Logo() {
  return <><span className="brand-mark"><LogoMark /></span><span className="brand-word">moneta</span></>;
}
