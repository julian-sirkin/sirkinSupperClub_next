import { postContentfulQuery } from '../postContentfulQuery';

const ENDPOINT = 'https://graphql.contentful.com/content/v1/spaces/abc/environments/master';
const mockedFetch = global.fetch as jest.Mock;

const respondWith = (body: string, status = 200) =>
  mockedFetch.mockResolvedValue({ ok: status >= 200 && status < 300, status, text: async () => body });

const loggedContexts = (spy: jest.SpyInstance): string[] =>
  spy.mock.calls.map((call) => JSON.parse(call[0]).context);

describe('postContentfulQuery', () => {
  let errorSpy: jest.SpyInstance;
  const originalToken = process.env.CONTENTFUL_DELIVERY_TOKEN;

  beforeEach(() => {
    process.env.CONTENTFUL_DELIVERY_TOKEN = 'secret-token';
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    process.env.CONTENTFUL_DELIVERY_TOKEN = originalToken;
  });

  it('returns the decoded response without logging when everything works', async () => {
    respondWith(JSON.stringify({ data: { ok: true } }));

    await expect(postContentfulQuery('ctx', ENDPOINT, 'query')).resolves.toEqual({ data: { ok: true } });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('logs the status and a body snippet, but not the token, on an HTTP error', async () => {
    respondWith(JSON.stringify({ errors: [{ message: 'Invalid access token' }] }), 401);

    const result = await postContentfulQuery('ctx', ENDPOINT, 'query');

    expect(result.errors).toHaveLength(1);
    const logLines = errorSpy.mock.calls.map((call) => call[0]).join('\n');
    expect(logLines).toContain('"status":401');
    expect(logLines).toContain('Invalid access token');
    expect(logLines).not.toContain('secret-token');
  });

  it('logs GraphQL errors returned with a 200 status', async () => {
    respondWith(JSON.stringify({ errors: [{ message: 'Query too complex' }] }));

    await postContentfulQuery('ctx', ENDPOINT, 'query');

    expect(loggedContexts(errorSpy)).toEqual(['ctx: GraphQL errors']);
  });

  it('logs and rethrows when the network request fails', async () => {
    mockedFetch.mockRejectedValue(new Error('network down'));

    await expect(postContentfulQuery('ctx', ENDPOINT, 'query')).rejects.toThrow('network down');
    expect(loggedContexts(errorSpy)).toEqual(['ctx: request failed']);
  });

  it('logs and rethrows when the body is not JSON', async () => {
    respondWith('<html>Bad gateway</html>', 502);

    await expect(postContentfulQuery('ctx', ENDPOINT, 'query')).rejects.toThrow();
    expect(loggedContexts(errorSpy)).toContain('ctx: response was not valid JSON');
  });

  it('logs a missing token so a credentials problem is obvious', async () => {
    delete process.env.CONTENTFUL_DELIVERY_TOKEN;
    respondWith(JSON.stringify({ data: {} }));

    await postContentfulQuery('ctx', ENDPOINT, 'query');

    const firstLine = JSON.parse(errorSpy.mock.calls[0][0]);
    expect(firstLine.message).toBe('CONTENTFUL_DELIVERY_TOKEN is not set');
  });
});
