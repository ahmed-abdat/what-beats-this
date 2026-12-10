import type { Metadata } from "next";
import { HostConsole } from "./host-console";

export const metadata: Metadata = {
  title: "Host",
  robots: { index: false, follow: false },
};

export default function HostPage() {
  return <HostConsole />;
}
