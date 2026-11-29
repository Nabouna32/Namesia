import { notFound } from "next/navigation";
import { CheckboxRippleFixture } from "@/tests/fixtures/CheckboxRippleFixture";

export const dynamic = "force-dynamic";

export default function CheckboxRippleTestPage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return <CheckboxRippleFixture />;
}
