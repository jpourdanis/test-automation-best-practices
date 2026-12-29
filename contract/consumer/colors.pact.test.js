/**
 * Consumer contract: what the web and mobile apps need from the Colors API.
 *
 * The tests call the real @color-app/shared client against a Pact mock server.
 * Matchers pin types and formats, not seed values, and only the calls and fields
 * the apps actually use are recorded (only the web app calls PUT).
 */
const { PactV4, MatchersV3 } = require('@pact-foundation/pact')
const { createApiClient } = require('@color-app/shared')
const { CONSUMER, PROVIDER, PACT_DIR } = require('../pact.config')

const { like, eachLike, regex } = MatchersV3

const hex = (example) => regex('^#[0-9A-Fa-f]{6}$', example)
const color = (name, value) => ({ name: like(name), hex: hex(value) })
const errorBody = (message) => ({ error: like(message) })
const notFoundBody = () => ({ message: like('Color not found') })
const JSON_HEADERS = { 'Content-Type': regex('application/json.*', 'application/json; charset=utf-8') }

const pact = new PactV4({ consumer: CONSUMER, provider: PROVIDER, dir: PACT_DIR, logLevel: 'warn' })

/** Runs one interaction and hands the test a client pointed at the mock server. */
const interaction = ({ state, description, request, status, body }, assert) =>
  pact
    .addInteraction()
    .given(state)
    .uponReceiving(description)
    .withRequest(request.method, request.path, (builder) => {
      if (request.body) builder.jsonBody(request.body)
    })
    .willRespondWith(status, (builder) => {
      builder.headers(JSON_HEADERS).jsonBody(body)
    })
    .executeTest(async (mockServer) => assert(createApiClient({ baseUrl: mockServer.url })))

const SEEDED = 'the default colors exist'

describe('Colors API consumer contract', () => {
  it('lists colors', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request for all colors',
        request: { method: 'GET', path: '/api/colors' },
        status: 200,
        body: eachLike(color('Red', '#e74c3c'))
      },
      async (api) => {
        const res = await api.getColors()

        expect(res.status).toBe(200)
        expect(await res.json()).toEqual([{ name: 'Red', hex: '#e74c3c' }])
      }
    ))

  it('gets one color by name', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request for the color Red',
        request: { method: 'GET', path: '/api/colors/Red' },
        status: 200,
        body: color('Red', '#e74c3c')
      },
      async (api) => {
        const res = await api.getColor('Red')

        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ name: 'Red', hex: '#e74c3c' })
      }
    ))

  it('gets a 404 with an error message for an unknown color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request for an unknown color',
        request: { method: 'GET', path: '/api/colors/Magenta' },
        status: 404,
        body: notFoundBody()
      },
      async (api) => {
        const res = await api.getColor('Magenta')

        expect(res.status).toBe(404)
        expect(await res.json()).toEqual({ message: 'Color not found' })
      }
    ))

  it('creates a color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to create a new color',
        request: { method: 'POST', path: '/api/colors', body: { name: 'Ocean', hex: '#1980e6' } },
        status: 201,
        body: color('Ocean', '#1980e6')
      },
      async (api) => {
        const res = await api.createColor({ name: 'Ocean', hex: '#1980e6' })

        expect(res.status).toBe(201)
        expect(await res.json()).toEqual({ name: 'Ocean', hex: '#1980e6' })
      }
    ))

  it('gets a 409 with an error message for a duplicate name', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to create a duplicate color',
        request: { method: 'POST', path: '/api/colors', body: { name: 'Red', hex: '#e74c3c' } },
        status: 409,
        body: errorBody('Color "Red" already exists')
      },
      async (api) => {
        const res = await api.createColor({ name: 'Red', hex: '#e74c3c' })

        expect(res.status).toBe(409)
        expect((await res.json()).error).toBeDefined()
      }
    ))

  it('gets a 400 with an error message for an invalid hex', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to create a color with an invalid hex',
        request: { method: 'POST', path: '/api/colors', body: { name: 'Ocean', hex: 'blue' } },
        status: 400,
        body: errorBody('hex must be a valid 6-digit hex format')
      },
      async (api) => {
        const res = await api.createColor({ name: 'Ocean', hex: 'blue' })

        expect(res.status).toBe(400)
        expect((await res.json()).error).toBeDefined()
      }
    ))

  it('updates a color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to update the color Red',
        request: { method: 'PUT', path: '/api/colors/Red', body: { name: 'Crimson', hex: '#dc143c' } },
        status: 200,
        body: color('Crimson', '#dc143c')
      },
      async (api) => {
        const res = await api.updateColor('Red', { name: 'Crimson', hex: '#dc143c' })

        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ name: 'Crimson', hex: '#dc143c' })
      }
    ))

  it('gets a 409 with an error message when renaming to an existing name', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to rename a color to an existing name',
        request: { method: 'PUT', path: '/api/colors/Red', body: { name: 'Yellow', hex: '#e74c3c' } },
        status: 409,
        body: errorBody('Color "Yellow" already exists')
      },
      async (api) => {
        const res = await api.updateColor('Red', { name: 'Yellow', hex: '#e74c3c' })

        expect(res.status).toBe(409)
        expect((await res.json()).error).toBeDefined()
      }
    ))

  it('gets a 404 with an error message when updating an unknown color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to update an unknown color',
        request: { method: 'PUT', path: '/api/colors/Magenta', body: { hex: '#ff00ff' } },
        status: 404,
        body: notFoundBody()
      },
      async (api) => {
        const res = await api.updateColor('Magenta', { hex: '#ff00ff' })

        expect(res.status).toBe(404)
        expect((await res.json()).message).toBeDefined()
      }
    ))

  it('deletes a color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to delete the color Red',
        request: { method: 'DELETE', path: '/api/colors/Red' },
        status: 200,
        body: {}
      },
      async (api) => {
        const res = await api.deleteColor('Red')

        expect(res.status).toBe(200)
      }
    ))

  it('gets a 404 with an error message when deleting an unknown color', () =>
    interaction(
      {
        state: SEEDED,
        description: 'a request to delete an unknown color',
        request: { method: 'DELETE', path: '/api/colors/Magenta' },
        status: 404,
        body: notFoundBody()
      },
      async (api) => {
        const res = await api.deleteColor('Magenta')

        expect(res.status).toBe(404)
        expect((await res.json()).message).toBeDefined()
      }
    ))
})
