/**
 * OpenAPI 3.0 document for the Colors API.
 *
 * Request-body schemas are derived from the Zod schemas in @color-app/shared via
 * z.toJSONSchema(), so validation rules (name/hex patterns, strictness) have a
 * single source of truth. Only human-facing documentation (descriptions,
 * examples) is added here.
 */
const { z } = require('zod')
const { CreateColorSchema, UpdateColorSchema } = require('@color-app/shared')

/** Converts a Zod schema to an OpenAPI 3.0 schema object and merges per-property docs. */
const toSchema = (zodSchema, propertyDocs) => {
  const schema = z.toJSONSchema(zodSchema, { target: 'openapi-3.0' })
  delete schema.$schema // JSON Schema dialect marker; not valid inside an OpenAPI document
  for (const [prop, docs] of Object.entries(propertyDocs)) {
    Object.assign(schema.properties[prop], docs)
  }
  return schema
}

const ColorSchemaDoc = toSchema(CreateColorSchema, {
  name: { minLength: 1, description: 'Human-readable color name', example: 'Turquoise' },
  hex: { description: 'Hex color code including the leading #', example: '#1abc9c' }
})

const UpdateColorSchemaDoc = {
  ...toSchema(UpdateColorSchema, {
    name: { minLength: 1, description: 'New name for the color', example: 'Turquoise' },
    hex: { description: 'New hex code for the color', example: '#1abc9c' }
  }),
  // Mirrors UpdateColorSchema's .refine() (at least one field), which JSON Schema
  // conversion cannot express on its own.
  anyOf: [{ required: ['name'] }, { required: ['hex'] }]
}

const ref = (name) => ({ $ref: `#/components/schemas/${name}` })
const json = (schema) => ({ content: { 'application/json': { schema } } })
const errorResponse = (description) => ({ description, ...json(ref('Error')) })
const messageResponse = (description, example) => ({
  description,
  ...json({ type: 'object', properties: { message: { type: 'string', example } } })
})

const nameParam = (description, example) => ({
  in: 'path',
  name: 'name',
  required: true,
  schema: { type: 'string', pattern: ColorSchemaDoc.properties.name.pattern },
  description,
  example
})

const buildOpenApiSpec = () => ({
  openapi: '3.0.0',
  info: {
    title: 'Colors API',
    version: '1.0.0',
    description:
      'A simple CRUD API for managing colors, backed by MongoDB. ' +
      'This API is used by the Test Automation Best Practices demo application.'
  },
  servers: [
    { url: 'https://test-automation-best-practices.vercel.app', description: 'Vercel Production Server' },
    { url: `http://localhost:${process.env.PORT || 5001}`, description: 'Local development server' }
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
    schemas: {
      Color: ColorSchemaDoc,
      Error: { type: 'object', properties: { error: { type: 'string', description: 'Error message' } } },
      UpdateColor: UpdateColorSchemaDoc
    }
  },
  paths: {
    '/api/colors': {
      get: {
        summary: 'Retrieve all colors',
        description: 'Returns the full list of colors stored in the database.',
        tags: ['Colors'],
        responses: {
          200: { description: 'A list of colors', ...json({ type: 'array', maxItems: 1000, items: ref('Color') }) },
          500: { description: 'Server error' }
        }
      },
      post: {
        summary: 'Create a new color',
        description:
          'Adds a new color to the database. Both `name` and `hex` are required. ' +
          'Returns 409 if a color with the same name already exists.\n',
        tags: ['Colors'],
        requestBody: { required: true, ...json(ref('Color')) },
        responses: {
          201: { description: 'Color created successfully', ...json(ref('Color')) },
          400: errorResponse('Invalid input data (e.g., empty name, invalid hex format)'),
          409: { description: 'A color with that name already exists' },
          429: { description: 'Too many requests' },
          500: { description: 'Server error' }
        }
      }
    },
    '/api/colors/{name}': {
      get: {
        summary: 'Retrieve a single color by name',
        description: 'Looks up a color by its name (case-sensitive).',
        tags: ['Colors'],
        parameters: [nameParam('The color name to look up', 'Red')],
        responses: {
          200: { description: 'The matching color', ...json(ref('Color')) },
          400: errorResponse('Invalid color name format'),
          404: { description: 'Color not found' },
          500: { description: 'Server error' }
        }
      },
      put: {
        summary: 'Update an existing color',
        description:
          'Updates the hex value (and optionally the name) of an existing color. ' +
          'The color is identified by its current name in the URL path.\n',
        tags: ['Colors'],
        parameters: [nameParam('Current name of the color to update', 'Turquoise')],
        requestBody: { required: true, ...json(ref('UpdateColor')) },
        responses: {
          200: { description: 'Color updated successfully', ...json(ref('Color')) },
          400: errorResponse('Invalid input data (e.g., empty name, invalid hex format)'),
          404: { description: 'Color not found' },
          409: { description: 'A color with the new name already exists' },
          500: { description: 'Server error' }
        }
      },
      delete: {
        summary: 'Delete a color by name',
        description: 'Permanently removes the color with the given name from the database.',
        tags: ['Colors'],
        parameters: [nameParam('Name of the color to delete', 'Yellow')],
        responses: {
          200: messageResponse('Color deleted successfully', 'Color "Yellow" deleted successfully'),
          400: errorResponse('Invalid color name format'),
          404: { description: 'Color not found' },
          500: { description: 'Server error' }
        }
      }
    },
    '/api/reseed': {
      post: {
        summary: 'Reseed the database with default colors',
        description:
          'Resets the database to the default seed state (Turquoise, Red, Yellow). ' +
          'Requires a valid Bearer token via the Authorization header. ' +
          'Intended for use in test suite before/beforeEach hooks to guarantee a clean state.\n',
        tags: ['Admin'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: messageResponse('Database reseeded successfully', 'Database reseeded successfully'),
          401: errorResponse('Unauthorized — missing or invalid Bearer token'),
          500: errorResponse('Failed to reseed database')
        }
      }
    }
  }
})

module.exports = { buildOpenApiSpec }
