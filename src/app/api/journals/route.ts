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
  const removeImage = formData.get("remove_image") === "true";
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
    image_url?: string | null;
  } = {
    user_id: user.id,
    tanggal,
    kegiatan,
    catatan,
    status,
  };
  if (imageUrl) {
    journalData.image_url = imageUrl;
  } else if (id && removeImage) {
    journalData.image_url = null;
  }

  if (id) {
    if (removeImage || imageUrl) {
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
          await supabase.storage.from("journal-images").remove([decodeURIComponent(oldPath)]);
        }
      }
    }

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
  revalidatePath("/rekap");
  redirect("/dashboard");
}
