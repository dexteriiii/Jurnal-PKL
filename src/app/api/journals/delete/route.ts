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
    await supabase
      .from("journals")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
  }

  revalidatePath("/dashboard");
  revalidatePath("/rekap");
  redirect("/dashboard");
}
