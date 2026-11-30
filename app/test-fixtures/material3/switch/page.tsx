import { notFound } from "next/navigation";
import { SwitchFixture } from "@/tests/fixtures/SwitchFixture";

export const dynamic = "force-dynamic";

export default function SwitchTestPage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return <SwitchFixture />;
}
