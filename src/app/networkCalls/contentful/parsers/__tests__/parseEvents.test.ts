import { BLOCKS } from '@contentful/rich-text-types';
import { ContentfulEventResponse } from '../../contentfulServices.types';
import { parseEvents } from '../parseEvents';

const richText = (text: string) => ({
  nodeType: BLOCKS.DOCUMENT,
  data: {},
  content: [
    {
      nodeType: BLOCKS.PARAGRAPH,
      data: {},
      content: [{ nodeType: 'text', value: text, marks: [], data: {} }],
    },
  ],
});

const buildEvent = (overrides: Record<string, unknown> = {}) => ({
  _id: 'event-1',
  title: 'Test Dinner',
  shortDescription: 'Short',
  price: 100,
  date: '2026-12-05T00:00:00.000Z',
  ticketsCollection: { items: [] },
  menu: { json: richText('menu') },
  longDescription: { json: richText('long') },
  ...overrides,
});

const parse = (events: Record<string, unknown>[]) =>
  parseEvents({ items: events } as unknown as ContentfulEventResponse);

describe('parseEvents', () => {
  it('returns no events when there is no data', () => {
    expect(parseEvents(null)).toEqual([]);
  });

  it('keeps the menu and long description when they exist', () => {
    const [event] = parse([buildEvent()]);
    expect(event.menu).toEqual(richText('menu'));
    expect(event.longDescription).toEqual(richText('long'));
  });

  it('does not throw when an event has no long description', () => {
    const [event] = parse([buildEvent({ longDescription: null })]);
    expect(event.longDescription.content).toEqual([]);
  });

  it('does not throw when an event has no menu', () => {
    const [event] = parse([buildEvent({ menu: null })]);
    expect(event.menu.content).toEqual([]);
  });

  it('still returns the other events when one is missing its rich text', () => {
    const events = parse([
      buildEvent({ _id: 'good' }),
      buildEvent({ _id: 'incomplete', longDescription: null, menu: null }),
    ]);
    expect(events.map((event) => event.contentfulEventId)).toEqual(['good', 'incomplete']);
  });
});
