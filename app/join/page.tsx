import JoinForm from "@/components/phone/JoinForm";

// Lets the sticky "Check my plan" bar clear the iPhone home indicator (env(safe-area-inset-bottom)).
export const viewport = { viewportFit: "cover" as const };

// /join?room=demo: the QR on the wall lands here.
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ room?: string | string[] }> }) {
  const { room } = await searchParams;
  const raw = Array.isArray(room) ? room[0] : room;
  const roomId = raw && /^[a-z0-9_-]{1,40}$/i.test(raw) ? raw : "demo";
  return <JoinForm roomId={roomId} />;
}
