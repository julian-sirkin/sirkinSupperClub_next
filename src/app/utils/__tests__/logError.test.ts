import { logError } from '../logError';

const readLoggedLine = (spy: jest.SpyInstance) => JSON.parse(spy.mock.calls[0][0]);

describe('logError', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('logs one JSON line with the context, message and timestamp', () => {
    logError('contentful.getEvents', new Error('boom'));

    const logged = readLoggedLine(errorSpy);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(logged).toMatchObject({ level: 'error', context: 'contentful.getEvents', message: 'boom' });
    expect(new Date(logged.at).toString()).not.toBe('Invalid Date');
  });

  it('includes the stack trace so the failing line can be found', () => {
    logError('ctx', new TypeError('bad value'));
    expect(readLoggedLine(errorSpy)).toMatchObject({ name: 'TypeError' });
    expect(readLoggedLine(errorSpy).stack).toContain('bad value');
  });

  it('includes extra details such as status codes', () => {
    logError('ctx', new Error('x'), { status: 401 });
    expect(readLoggedLine(errorSpy).status).toBe(401);
  });

  it('handles values that are not Error objects', () => {
    logError('ctx', 'just a string');
    expect(readLoggedLine(errorSpy).message).toBe('just a string');
  });
});
