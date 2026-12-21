import { bulkMarksSchema } from '@/contracts/participants';
import { parseJson, route } from '@/server/http';
import { bulkUpdateMarks } from '@/server/services/participants';

// PATCH /api/participants/bulk-marks：參與人員頁勾選多位，一次加上或移除標示（兒童椅、素食、只顯示貴賓；D-032）
export const PATCH = route(async ({ req }) => Response.json(await bulkUpdateMarks(await parseJson(req, bulkMarksSchema))));
