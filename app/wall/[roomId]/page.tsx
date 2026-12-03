import Wall from "@/components/wall/Wall";

// The projector wall. ?fixture=empty|joined|won renders a demo-step fixture (rehearsal / design work).
export default async function WallPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ fixture?: string }>;
}) {
  const { roomId } = await params;
  const { fixture } = await searchParams;
  return <Wall roomId={roomId} fixture={fixture ?? null} />;
}
