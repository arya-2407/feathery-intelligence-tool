import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export default function Demo() {
  if (/^https?:\/\//i.test(process.env.DEMO_URL || "")) redirect(process.env.DEMO_URL);
  redirect("https://www.youtube.com/watch?v=qJxc6jNuFiY");
}
