import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import RekapClient from "./rekap-client";

export const dynamic = "force-dynamic";

export default async function RekapPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { data: journals } = await supabase
    .from("journals")
    .select("*")
    .order("tanggal", { ascending: true });

  return <RekapClient userEmail={user.email || ""} initialJournals={journals || []} />;
}
