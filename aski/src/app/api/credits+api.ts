/** FASHN hesabındaki kalan krediyi döndürür (önceden hazırlama onayında gösterilir). */
import { errorResponse, fashnCredits } from '@/server/fashn';

export async function GET() {
  try {
    return Response.json({ credits: await fashnCredits() });
  } catch (e) {
    return errorResponse(e);
  }
}
