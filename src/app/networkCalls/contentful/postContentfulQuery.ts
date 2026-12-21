import { logError } from "@/app/utils/logError"

export type ContentfulGraphQLResponse = {
    data?: any
    errors?: { message: string }[]
}

const BODY_SNIPPET_LENGTH = 300

const getEndpointHost = (endpoint: string) => {
    try {
        return new URL(endpoint).host
    } catch {
        return "invalid-endpoint"
    }
}

/**
 * POSTs a GraphQL query to Contentful and logs anything that goes wrong
 * (missing token, network failure, non-2xx status, unreadable body, GraphQL errors).
 * Only a network failure or unreadable body throws; HTTP and GraphQL errors are
 * returned in the response so callers keep their existing handling.
 */
export const postContentfulQuery = async (
    context: string,
    endpoint: string,
    query: string,
    cache?: RequestCache
): Promise<ContentfulGraphQLResponse> => {
    const endpointHost = getEndpointHost(endpoint)
    const token = process.env.CONTENTFUL_DELIVERY_TOKEN

    if (!token) {
        logError(context, new Error("CONTENTFUL_DELIVERY_TOKEN is not set"), { endpointHost })
    }

    let response: Response
    try {
        response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query }),
            ...(cache ? { cache } : {}),
        })
    } catch (error) {
        logError(`${context}: request failed`, error, { endpointHost })
        throw error
    }

    const bodyText = await response.text()
    const bodySnippet = bodyText.slice(0, BODY_SNIPPET_LENGTH)

    if (!response.ok) {
        logError(`${context}: Contentful returned an error status`, new Error(`HTTP ${response.status}`), {
            endpointHost,
            status: response.status,
            body: bodySnippet,
        })
    }

    let decodedResponse: ContentfulGraphQLResponse
    try {
        decodedResponse = JSON.parse(bodyText)
    } catch (error) {
        logError(`${context}: response was not valid JSON`, error, {
            endpointHost,
            status: response.status,
            body: bodySnippet,
        })
        throw error
    }

    if (decodedResponse?.errors?.length) {
        const messages = decodedResponse.errors.map((error) => error.message).join("; ")
        logError(`${context}: GraphQL errors`, new Error(messages), { endpointHost, status: response.status })
    }

    return decodedResponse
}
