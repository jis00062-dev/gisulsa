import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, deviceAllowed, verify } from "@/lib/access";
import Tabs from "./tabs";
import ThemeButton from "./theme-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const session = verify(jar.get(COOKIE_NAME)?.value);
  if (!session) redirect("/login");
  if (!(await deviceAllowed(session))) redirect("/login?error=device#start");
  return (
    <>
      <ThemeButton />
      {children}
      <Tabs />
    </>
  );
}
