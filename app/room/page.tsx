import BoardRoom from "@/components/BoardRoom";

export default async function RoomPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return <BoardRoom roomId={id || "demo"} />;
}
