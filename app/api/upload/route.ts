import { requireApiUser } from "@/lib/server/api-auth";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { uploadToCloudinary } from "@/lib/server/cloudinary";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;

  const form = await request.formData().catch(() => null);
  if (!form) return jsonError("No file provided.", 400);

  const file = form.get("file") ?? form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return jsonError("Please select a file to upload.", 400);
  }

  const folder = (form.get("folder") as string) || "speciverse/uploads";

  try {
    const result = await uploadToCloudinary(file, { folder });
    return Response.json(
      {
        url: result.secureUrl,
        publicId: result.publicId,
        width: result.width,
        height: result.height,
        format: result.format,
      },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
