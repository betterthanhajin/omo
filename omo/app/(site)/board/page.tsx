import { Suspense } from "react";
import { OmoBoard } from "@/components/omo-board";

export default function BoardPage() {
  return (
    <Suspense>
      <OmoBoard />
    </Suspense>
  );
}
