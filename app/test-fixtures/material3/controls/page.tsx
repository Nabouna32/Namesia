import { notFound } from "next/navigation";
import { Material3ControlsFixture } from "./controls-fixture";

export const dynamic = "force-dynamic";

export default function Material3ControlsFixturePage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return <Material3ControlsFixture />;
}
