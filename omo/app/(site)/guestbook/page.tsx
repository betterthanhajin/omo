import Guestbook from "@/components/omo-guest-book";
import GuestbookAdmin from "@/components/guestbook-admin";

export default async function GuestbookPage({
  searchParams,
}: {
  searchParams: Promise<{ admin?: string }>;
}) {
  return (await searchParams).admin === "1" ? <GuestbookAdmin /> : <Guestbook />;
}
