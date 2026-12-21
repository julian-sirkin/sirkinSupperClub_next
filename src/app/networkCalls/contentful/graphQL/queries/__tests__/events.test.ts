import { buildUpcomingEventsQuery, eventsQuery } from '../events';

const NOW = new Date('2026-12-20T12:00:00.000Z');

describe('buildUpcomingEventsQuery', () => {
  it('only asks for events dated now or later', () => {
    expect(buildUpcomingEventsQuery(NOW)).toContain('date_gte: "2026-12-20T12:00:00.000Z"');
  });

  it('still includes events with no date, which the site treats as upcoming', () => {
    expect(buildUpcomingEventsQuery(NOW)).toContain('date_exists: false');
  });

  it('selects the same fields as the full events query', () => {
    const stripFilter = (query: string) => query.replace(/, where: \{.*\}\)/, ')');
    expect(stripFilter(buildUpcomingEventsQuery(NOW))).toBe(eventsQuery);
  });

  it('leaves the regular events query unfiltered', () => {
    expect(eventsQuery).not.toContain('where');
  });
});
