import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function POST(request: Request) {
  const formData = await request.formData();
  const id = formData.get("id") as string;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (id) {
    const { data: existingJournal } = await supabase
      .from("journals")
      .select("image_url")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    const oldUrl = existingJournal?.image_url as string | null | undefined;
    if (oldUrl && oldUrl.includes("/journal-images/")) {
      const oldPath = oldUrl.split("/journal-images/")[1]?.split("?")[0];
      if (oldPath) {
        await supabase.storage
          .from("journal-images")
          .remove([decodeURIComponent(oldPath)]);
      }
    }

    const { error: deleteError } = await supabase
      .from("journals")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      redirect(`/dashboard?error=${encodeURIComponent(`Gagal menghapus jurnal: ${deleteError.message}`)}`);
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/rekap");
  redirect("/dashboard?success=deleted");
}
