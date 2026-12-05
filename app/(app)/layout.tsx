import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verify } from "@/lib/access";
import Tabs from "./tabs";
import ThemeButton from "./theme-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  if (!verify(jar.get(COOKIE_NAME)?.value)) redirect("/login");
  return (
    <>
      <ThemeButton />
      {children}
      <Tabs />
    </>
  );
}
