import { DeskRoom } from "@/components/desk/DeskRoom";

/**
 * /desk and /diary/[id] share this layout, so the desk scene and the book
 * stay mounted while the URL changes: opening and closing animate smoothly.
 */
export default function RoomLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <DeskRoom />
      {children}
    </>
  );
}
