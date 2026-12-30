# OpenAPI specification

[← Back to the README](../../README.md)

`server/openapi.json` is generated. Don't edit it by hand.

```mermaid
flowchart TD
  Z["packages/shared/src/schemas/color.ts<br/>Zod validation rules"] -- "z.toJSONSchema()" --> O["server/openapi.js<br/>adds paths, responses, docs"]
  O --> L["Live: /openapi.json and /api-docs"]
  O -- "npm run generate:openapi" --> J["server/openapi.json<br/>committed"]
  J -- "npm run generate:client" --> T["packages/shared/src/api/openapi.d.ts<br/>types for the API client"]
```

**What comes from where**

- **Request bodies** (`Color`, `UpdateColor`) are derived from the Zod schemas, so a validation rule changes in one place.
- **Paths, parameters, responses, descriptions and examples** are written by hand in `server/openapi.js`. A change to a route in `server/index.js` doesn't update them on its own.

**After changing a schema or an endpoint**

```bash
npm run build:shared           # the server reads the built shared package
npm run generate:client        # regenerates openapi.json, then the TypeScript types
npx prettier --write server/openapi.json packages/shared/src/api/openapi.d.ts  # match the committed style
npm run vendor:shared          # refreshes the mobile app's copy of the shared package
npm run contract:openapi:check # regenerates openapi.json and compares it with git
npm run contract:client:check  # the same for openapi.d.ts
```

Commit the generated files with the source change. Both checks fail while a regenerated file differs from what is staged or committed, so stage the files first.

**Who uses it**

| Consumer                                      | Reads                               |
| --------------------------------------------- | ----------------------------------- |
| Swagger UI and Schemathesis                   | the live `/openapi.json`            |
| Client type generation and the `oasdiff` gate | the committed `server/openapi.json` |

CI regenerates both files and fails if either differs from what is committed (`contract:openapi:check` and `contract:client:check`).
