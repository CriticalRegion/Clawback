import Link from "next/link";

// Plain entry links. The UI owner (@naman) replaces this page.
export default function Home() {
  return (
    <main style={{ padding: 24 }}>
      <h1>Clawback</h1>
      <ul>
        <li>
          <Link href="/wall/demo">/wall/demo</Link>
        </li>
        <li>
          <Link href="/join?room=demo">/join?room=demo</Link>
        </li>
      </ul>
    </main>
  );
}
