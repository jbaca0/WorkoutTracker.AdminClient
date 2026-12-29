import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FeedbackStatus } from '../Enums/FeedbackStatus'
import { FeedbackService } from '../Services/FeedbackService'

const fetchMock = vi.fn<typeof fetch>()

function lastRequest() {
  const [url, init] = fetchMock.mock.lastCall!
  return { url, method: init?.method, body: init?.body }
}

describe('FeedbackService', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('asks for new feedback, whose status value is zero', async () => {
    fetchMock.mockResolvedValue(Response.json({ feedback: [], totalCount: 0 }))

    await FeedbackService.getFeedback({ status: FeedbackStatus.New, limit: 25, offset: 50 })

    expect(lastRequest().url).toBe('https://server.test/admin/feedback?limit=25&offset=50&status=0')
  })

  it('leaves the status out when asking for everything', async () => {
    fetchMock.mockResolvedValue(Response.json({ feedback: [], totalCount: 0 }))

    await FeedbackService.getFeedback({ limit: 25, offset: 0 })

    expect(lastRequest().url).toBe('https://server.test/admin/feedback?limit=25&offset=0')
  })

  it.each([
    ['  Duplicate ', '{"reason":"Duplicate"}'],
    ['   ', '{}'],
  ])('dismisses with the reason %o', async (reason, body) => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await FeedbackService.dismissFeedback('f1', reason)

    expect(lastRequest()).toEqual({
      url: 'https://server.test/admin/feedback/f1/dismiss', method: 'POST', body,
    })
  })

  it('restores with a POST', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await FeedbackService.restoreFeedback('f1')

    expect(lastRequest()).toEqual({
      url: 'https://server.test/admin/feedback/f1/restore', method: 'POST', body: undefined,
    })
  })
})
