import { notFound } from "next/navigation";
import { Material3SearchBarFixture } from "./search-bar-fixture";

export const dynamic = "force-dynamic";

export default function SearchBarFixturePage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return <Material3SearchBarFixture />;
}
