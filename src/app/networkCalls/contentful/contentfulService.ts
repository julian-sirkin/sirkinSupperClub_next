import { ParsedEvent } from "./contentfulServices.types"
import { buildUpcomingEventsQuery, eventsQuery } from "./graphQL/queries/events"
import { photoAlbumQuery } from "./graphQL/queries/photoAlbum"
import { parseEvents } from "./parsers/parseEvents"
import { parsePhotoGallery } from "./parsers/parsePhotoGallery"
import { postContentfulQuery } from "./postContentfulQuery"
import { getTicketsByIdAndEvent } from "@/app/api/queries/select"
import { logError } from "@/app/utils/logError"

export const contentfulService = () => {
    const contentfulEndpoint = process.env.CONTENTFUL_GRAPHQL_ENDPOINT
    
    // Log endpoint info (masked for security)
    if (contentfulEndpoint) {
        const envMatch = contentfulEndpoint.match(/environments\/([^/]+)/);
        const environment = envMatch ? envMatch[1] : 'master';
        const isPreview = contentfulEndpoint.includes('preview') || environment !== 'master';
        const envType = isPreview ? 'PREVIEW/DEV' : 'PRODUCTION';
        
        console.log(`🔵 [Contentful] ${envType}`);
    } else {
        logError('contentful.config', new Error('CONTENTFUL_GRAPHQL_ENDPOINT is not set'));
    }

    const getPhotoGallery = async () => {
        if (!contentfulEndpoint) {
            return []
        }

        const decodedResponse = await postContentfulQuery("contentful.getPhotoGallery", contentfulEndpoint, photoAlbumQuery)
        return await parsePhotoGallery(decodedResponse.data)
    }

    const getEvents = async (): Promise<ParsedEvent[]> => {
        if (!contentfulEndpoint) {
            return []
        }

        const decodedResponse = await postContentfulQuery("contentful.getEvents", contentfulEndpoint, eventsQuery, "no-store")

        if (decodedResponse?.data?.eventTypeCollection) {
            const parsedEvents = parseEvents(decodedResponse.data.eventTypeCollection)
            console.log(`[Contentful] getEvents fetched ${decodedResponse.data.eventTypeCollection.items?.length ?? 0} events`);
            return await updateTicketsAvailability(parsedEvents)
        }

        logError("contentful.getEvents", new Error("Response had no eventTypeCollection data"))
        return parseEvents(null)
    }

    const fetchEventsWithoutDB = async (context: string, query: string): Promise<ParsedEvent[]> => {
        if (!contentfulEndpoint) {
            return []
        }

        const decodedResponse = await postContentfulQuery(context, contentfulEndpoint, query, "no-store")

        if (decodedResponse?.data?.eventTypeCollection) {
            const events = decodedResponse.data.eventTypeCollection
            
            // Log just event count and titles
            console.log(`Fetched ${events.items.length} events from Contentful:`, 
                events.items.map((e: { title: string }) => e.title).join(', '));
            
            return parseEvents(events)
        }

        logError(context, new Error("Response had no eventTypeCollection data"))
        return parseEvents(null)
    }

    const getEventsWithoutDB = () => fetchEventsWithoutDB("contentful.getEventsWithoutDB", eventsQuery)

    const getUpcomingEventsWithoutDB = () =>
        fetchEventsWithoutDB("contentful.getUpcomingEventsWithoutDB", buildUpcomingEventsQuery(new Date()))

    const updateTicketsAvailability = async (parsedEvents: ParsedEvent[]): Promise<ParsedEvent[]> => {
        try {
            // If there's no database connection, just return the events
            if (!process.env.TURSO_CONNECTION_URL || !process.env.TURSO_AUTH_TOKEN) {
                logError('contentful.updateTicketsAvailability', new Error('Database connection credentials missing, skipping ticket availability update'));
                return parsedEvents;
            }

            const allTickets = parsedEvents.flatMap(event => 
                event.tickets.map(ticket => ({ 
                    ...ticket, 
                    contentfulEventId: event.contentfulEventId
                }))
            )

            const reshapedTickets = allTickets.map(ticket => ({
                contentfulTicketId: ticket.contentfulTicketId,
                eventContentfulId: ticket.contentfulEventId
            }))
            
            console.log('Fetching tickets from database...')
            const dbTickets = await getTicketsByIdAndEvent(reshapedTickets as { contentfulTicketId: string; eventContentfulId: string }[])
            
            return parsedEvents.map(event => ({
                ...event,
                tickets: event.tickets.map(ticket => {
                    const dbTicket = dbTickets.find(dbTicket => dbTicket.ticket.contentfulId === ticket.contentfulTicketId)
                    return dbTicket ? {
                        ...ticket,
                        ticketsAvailable: dbTicket.ticket.totalAvailable - dbTicket.ticket.totalSold
                    } : ticket
                })
            }))
        } catch (error) {
            logError('contentful.updateTicketsAvailability', error)
            // Return the original events without DB integration as a fallback
            return parsedEvents
        }
    }

    return { getPhotoGallery, getEvents, getEventsWithoutDB, getUpcomingEventsWithoutDB }
}
