import type { Metadata } from "next";
import NameWorkspace from "@/components/onboarding/NameWorkspace";

export const metadata: Metadata = { title: "Name your workspace" };

export default function NameWorkspacePage() {
  return <NameWorkspace />;
}
