import NameAnything from "@/components/wall/NameAnything";
import Wall from "@/components/wall/Wall";
import { breadthItems } from "@/lib/more/breadth";

export default async function WallPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ fixture?: string; claw?: string }>;
}) {
  const { roomId } = await params;
  const { fixture, claw } = await searchParams;
  return (
    <>
      <Wall roomId={roomId} fixture={fixture ?? null} replay={claw === "replay"} breadth={breadthItems()} />
      <NameAnything />
    </>
  );
}
