import { createClient } from "@/lib/supabase/server";
import { isAttendanceStatus } from "@/lib/team-attendance";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(request: Request) {
  const formData = await request.formData();
  const id = String(formData.get("id") ?? "").trim();
  const tanggal = String(formData.get("tanggal") ?? "").trim();
  const kegiatan = String(formData.get("kegiatan") ?? "").trim();
  const catatan = String(formData.get("catatan") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim().toLowerCase();
  const removeImage = formData.get("remove_image") === "true";
  const imageFile = formData.get("image") as File | null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    redirect(`/dashboard?error=${encodeURIComponent("Format tanggal tidak valid.")}`);
  }
  if (!isAttendanceStatus(status)) {
    redirect(`/dashboard?error=${encodeURIComponent("Status kehadiran tidak valid.")}`);
  }
  if (!kegiatan) {
    redirect(`/dashboard?error=${encodeURIComponent("Uraian kegiatan wajib diisi.")}`);
  }

  let imageUrl = null;
  if (imageFile && imageFile.size > 0) {
    if (imageFile.size > MAX_IMAGE_BYTES) {
      redirect(`/dashboard?error=${encodeURIComponent("Ukuran foto maksimal 5 MB.")}`);
    }
    if (!ALLOWED_IMAGE_TYPES.has(imageFile.type)) {
      redirect(`/dashboard?error=${encodeURIComponent("Format foto harus JPG, PNG, WebP, atau GIF.")}`);
    }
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
  redirect(`/dashboard?success=${id ? "updated" : "saved"}`);
}
