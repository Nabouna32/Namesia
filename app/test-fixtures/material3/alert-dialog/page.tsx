import { notFound } from "next/navigation";
import { Material3AlertDialogFixture } from "./alert-dialog-fixture";

export const dynamic = "force-dynamic";

export default function AlertDialogFixturePage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return <Material3AlertDialogFixture />;
}
