import { NextResponse } from "next/server";
import { getGameWithUserProgress } from "@/services/retroachievements.service";

/**
 * GET /api/retroachievements/[gameId]
 *
 * Proxy no servidor para a API do RetroAchievements: a chave
 * (RA_API_KEY, sem NEXT_PUBLIC_) fica só no servidor e nunca é
 * enviada ao navegador. Retorna o mesmo formato que o
 * AchievementsPanel já consumia, ou null quando não configurado.
 */
export async function GET(_request, { params }) {
  const { gameId } = await params;

  // ID do RetroAchievements é numérico; qualquer outra coisa é inválida.
  if (!/^\d+$/.test(String(gameId))) {
    return NextResponse.json(null, { status: 400 });
  }

  const result = await getGameWithUserProgress(gameId);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
