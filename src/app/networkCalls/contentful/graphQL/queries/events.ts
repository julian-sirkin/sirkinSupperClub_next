const buildEventsQuery = (whereClause = "") => `query fetch{
    eventTypeCollection(limit:30, order: date_DESC${whereClause}){
    items{
        _id
        title
        date
        presaleEnabled
        presalePassword
        presaleEndsAt
        shortDescription
        longDescription{
            json
        }
        price
        menu{
            json
        }
        ticketsCollection(limit:6){
            items{
                _id
                title
                ticketTime
                ticketsAvailable
                price
                addonCollection(limit:5){
                    items{
                        _id
                        title
                        price
                    }
                }
                }
            }
        }
    }
}`

export const eventsQuery = buildEventsQuery()

/** Events dated now or later, plus events with no date (treated as upcoming everywhere else). */
export const buildUpcomingEventsQuery = (now: Date) =>
    buildEventsQuery(`, where: { OR: [{ date_gte: "${now.toISOString()}" }, { date_exists: false }] }`)
