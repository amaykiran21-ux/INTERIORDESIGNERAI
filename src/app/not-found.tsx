import Link from "next/link";

export default function NotFound() {
  return (
    <main className="designs">
      <h1>We can&rsquo;t find that</h1>
      <p>
        The page may have moved, or the room may belong to another account. <Link href="/studio">Design a room</Link> instead.
      </p>
    </main>
  );
}
