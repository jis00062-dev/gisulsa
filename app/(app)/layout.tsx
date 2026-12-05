import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verify } from "@/lib/access";
import Tabs from "./tabs";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  if (!verify(jar.get(COOKIE_NAME)?.value)) redirect("/login");
  return (
    <>
      {children}
      <Tabs />
    </>
  );
}
