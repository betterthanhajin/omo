import Guestbook from "@/components/omo-guest-book";
import GuestbookAdmin from "@/components/guestbook-admin";

export default function GuestbookPage({
  searchParams,
}: {
  searchParams: { admin?: string };
}) {
  return searchParams.admin === "1" ? <GuestbookAdmin /> : <Guestbook />;
}
