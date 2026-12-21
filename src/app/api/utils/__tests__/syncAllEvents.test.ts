const mockGetUpcomingEventsWithoutDB = jest.fn();
const mockGetEventsWithoutDB = jest.fn();

jest.mock('@/app/networkCalls/contentful/contentfulService', () => ({
  contentfulService: () => ({
    getUpcomingEventsWithoutDB: mockGetUpcomingEventsWithoutDB,
    getEventsWithoutDB: mockGetEventsWithoutDB,
  }),
}));
jest.mock('../dbOperations/addNewEvent', () => ({ addNewEvent: jest.fn().mockResolvedValue(1) }));
jest.mock('../dbOperations/updateExistingEvent', () => ({ updateExistingEvent: jest.fn() }));
jest.mock('../dbOperations/processEventTickets', () => ({
  processEventTickets: jest.fn().mockResolvedValue({ ticketsCreated: 2, ticketsUpdated: 0, errors: [] }),
}));
jest.mock('@/app/api/queries/select', () => ({ findEventByContentfulId: jest.fn().mockResolvedValue([]) }));

import { syncAllEvents } from '../syncAllEvents';

const upcomingEvent = {
  contentfulEventId: 'event-1',
  title: 'Steak Night',
  date: new Date('2027-01-02T00:00:00.000Z'),
  tickets: [],
};

describe('syncAllEvents', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('only requests upcoming events from Contentful, never the full history', async () => {
    mockGetUpcomingEventsWithoutDB.mockResolvedValue([upcomingEvent]);

    const result = await syncAllEvents();

    expect(mockGetUpcomingEventsWithoutDB).toHaveBeenCalledTimes(1);
    expect(mockGetEventsWithoutDB).not.toHaveBeenCalled();
    expect(result).toMatchObject({ success: true, eventsCreated: 1, ticketsCreated: 2 });
  });

  it('does nothing when there are no upcoming events', async () => {
    mockGetUpcomingEventsWithoutDB.mockResolvedValue([]);

    const result = await syncAllEvents();

    expect(result).toMatchObject({ success: true, eventsCreated: 0, eventsUpdated: 0 });
  });

  it('reports a failure when Contentful cannot be reached', async () => {
    mockGetUpcomingEventsWithoutDB.mockRejectedValue(new Error('network down'));

    const result = await syncAllEvents();

    expect(result).toMatchObject({ success: false, error: 'network down' });
  });
});
