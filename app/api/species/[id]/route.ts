import { logActivity } from "@/lib/server/activity-log";
import { requireApiUser } from "@/lib/server/api-auth";
import { toErrorResponse } from "@/lib/server/http";
import { broadcastRealtime } from "@/lib/server/realtime";
import { deleteSpecies, getSpeciesById } from "@/lib/server/species-records";

type SpeciesRouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: SpeciesRouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;

  try {
    const { id } = await context.params;
    const existing = await getSpeciesById(id);
    await deleteSpecies(id);
    broadcastRealtime({ type: "species_changed", action: "delete" });
    await logActivity({
      actorId: user.id,
      actorName: user.name,
      action: "delete_species",
      targetType: "species",
      targetId: id,
      targetName: existing?.name ?? id,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
