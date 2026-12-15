import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="DROPZONE home"
      className="font-display text-2xl leading-none tracking-wider uppercase"
    >
      <span className="text-neon-gradient">Drop</span>
      <span>zone</span>
    </Link>
  );
}
