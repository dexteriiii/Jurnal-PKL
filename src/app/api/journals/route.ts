import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function POST(request: Request) {
  const formData = await request.formData();
  const id = formData.get("id") as string;
  const tanggal = formData.get("tanggal") as string;
  const kegiatan = formData.get("kegiatan") as string;
  const catatan = formData.get("catatan") as string;
  const status = formData.get("status") as string;
  const imageFile = formData.get("image") as File | null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let imageUrl = null;
  if (imageFile && imageFile.size > 0) {
    const fileExt = imageFile.name.split(".").pop() || "jpg";
    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
    const arrayBuffer = await imageFile.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("journal-images")
      .upload(fileName, fileBuffer, {
        contentType: imageFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      redirect(`/dashboard?error=${encodeURIComponent(`Gagal upload gambar: ${uploadError.message}`)}`);
    } else {
      const { data: { publicUrl } } = supabase.storage
        .from("journal-images")
        .getPublicUrl(fileName);
      imageUrl = publicUrl;
    }
  }

  const journalData: {
    user_id: string;
    tanggal: string;
    kegiatan: string;
    catatan: string;
    status: string;
    image_url?: string;
  } = {
    user_id: user.id,
    tanggal,
    kegiatan,
    catatan,
    status,
  };
  if (imageUrl) journalData.image_url = imageUrl;

  if (id) {
    const { error: updateError } = await supabase
      .from("journals")
      .update(journalData)
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Update error:", updateError);
      redirect(`/dashboard?error=${encodeURIComponent(`Gagal memperbarui jurnal: ${updateError.message}`)}`);
    }
  } else {
    const { error: insertError } = await supabase.from("journals").insert(journalData);

    if (insertError) {
      console.error("Insert error:", insertError);
      redirect(`/dashboard?error=${encodeURIComponent(`Gagal menyimpan jurnal: ${insertError.message}`)}`);
    }
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
