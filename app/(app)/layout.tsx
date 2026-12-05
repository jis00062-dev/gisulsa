import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, deviceAllowed, verify } from "@/lib/access";
import Tabs from "./tabs";
import ThemeButton from "./theme-button";
import Notices from "./notices";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const session = verify(jar.get(COOKIE_NAME)?.value);
  if (!session) redirect("/login");
  if (!(await deviceAllowed(session))) redirect("/login?error=device#start");
  return (
    <>
      <a className="brand" href="/" aria-label="Pocket Teacher 처음 화면">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={32} height={32} />
        <span>Pocket Teacher</span>
      </a>
      <ThemeButton />
      <div className="notices">
        <Notices />
      </div>
      {children}
      <Tabs />
    </>
  );
}
