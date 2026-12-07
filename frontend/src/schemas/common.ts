/** Schémas Zod partagés par les formulaires et les query params. */

import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Identifiant invalide");
