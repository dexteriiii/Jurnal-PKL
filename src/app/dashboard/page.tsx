import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const params = await searchParams;

  const { data: journals } = await supabase
    .from("journals")
    .select("id, tanggal, kegiatan, catatan, status, image_url")
    .order("tanggal", { ascending: false });

  return (
    <DashboardClient
      userEmail={user.email || ""}
      initialJournals={journals || []}
      errorMessage={params?.error || null}
      successCode={params?.success || null}
    />
  );
}
