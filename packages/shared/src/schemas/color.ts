import { z } from 'zod'

// Strict regex: allows Latin, Latin-Extended, Greek, Cyrillic letters, combining marks,
// digits, and interior spaces; uses explicit BMP ranges (no /u flag) for OpenAPI 3.0 / AJV compatibility.
export const STRICT_NAME_REGEX =
  /^[A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF\u1F00-\u1FFF](?:[\u0300-\u036FA-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF\u1F00-\u1FFF ]*[\u0300-\u036FA-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF\u1F00-\u1FFF])?$/
export const STRICT_NAME_MSG =
  'name must contain alphanumeric characters and spaces only, and at least one alphanumeric character'

export const normalizeColorName = (name: string): string => name.normalize('NFC')

// ColorSchema validates API responses (loose — name and hex must simply be strings)
export const ColorSchema = z.object({
  name: z.string(),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/)
})

export type Color = z.infer<typeof ColorSchema>

// CreateColorSchema validates POST /api/colors request bodies (strict input validation).
// Note: Zod v4 removed required_error; missing fields produce the default Zod v4 message
// 'Invalid input: expected string, received undefined', which is what the tests assert.
export const CreateColorSchema = z
  .object({
    name: z.string().regex(STRICT_NAME_REGEX, STRICT_NAME_MSG),
    hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'hex must be a valid 6-digit hex format (e.g., #1abc9c)')
  })
  .strict()

// UpdateColorSchema validates PUT /api/colors/:name request bodies (all fields optional, at least one required)
export const UpdateColorSchema = z
  .object({
    name: z.string().regex(STRICT_NAME_REGEX, STRICT_NAME_MSG).optional(),
    hex: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'hex must be a valid 6-digit hex format')
      .optional()
  })
  .strict()
  .refine((data) => data.name !== undefined || data.hex !== undefined, {
    message: 'At least one field to update must be provided'
  })
