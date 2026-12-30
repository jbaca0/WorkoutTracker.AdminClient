import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Feedback from '../Domain/Feedback'
import { FeedbackStatus } from '../Enums/FeedbackStatus'
import FeedbackPage from '../Pages/FeedbackPage/FeedbackPage'
import { FeedbackService } from '../Services/FeedbackService'

vi.mock('../Services/FeedbackService', () => ({
  FeedbackService: { getFeedback: vi.fn(), dismissFeedback: vi.fn(), restoreFeedback: vi.fn() },
}))

const getFeedback = vi.mocked(FeedbackService.getFeedback)
const dismissFeedback = vi.mocked(FeedbackService.dismissFeedback)
const restoreFeedback = vi.mocked(FeedbackService.restoreFeedback)

const item = new Feedback({
  Id: 'f1', Body: 'The timer never stops', Screen: 'workout', UserEmail: 'lifter@example.com',
})
const dismissed = new Feedback({
  Id: 'f2', Body: 'Old report', Status: FeedbackStatus.Dismissed, DismissReason: 'Duplicate',
})
const pageOf = (...feedback: Feedback[]) => ({ feedback, totalCount: feedback.length })

async function chooseStatus(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
  await userEvent.click(await screen.findByRole('option', { name }))
}

async function openDismissDialog() {
  await userEvent.click(await screen.findByRole('button', { name: 'Dismiss' }))
  return within(await screen.findByRole('dialog'))
}

describe('FeedbackPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getFeedback.mockResolvedValue(pageOf(item))
  })

  it('opens on new feedback and shows its details', async () => {
    render(<FeedbackPage />)

    expect(await screen.findByText('The timer never stops')).toBeInTheDocument()
    expect(screen.getByText('Workout')).toBeInTheDocument()
    expect(screen.getByText('lifter@example.com')).toBeInTheDocument()
    expect(getFeedback).toHaveBeenCalledWith({ status: FeedbackStatus.New, limit: 25, offset: 0 })
  })

  it('says so when there is nothing to show', async () => {
    getFeedback.mockResolvedValue(pageOf())
    render(<FeedbackPage />)

    expect(await screen.findByText('No feedback found')).toBeInTheDocument()
  })

  it('shows an error, not an empty list, when loading fails', async () => {
    getFeedback.mockRejectedValue(new Error('offline'))
    render(<FeedbackPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load feedback. offline")
    expect(screen.queryByText('No feedback found')).not.toBeInTheDocument()
  })

  it('dismisses with a reason and reloads', async () => {
    render(<FeedbackPage />)
    const dialog = await openDismissDialog()
    await userEvent.type(dialog.getByLabelText('Reason (optional)'), 'Duplicate')
    getFeedback.mockResolvedValue(pageOf())

    await userEvent.click(dialog.getByRole('button', { name: 'Dismiss' }))

    expect(dismissFeedback).toHaveBeenCalledWith('f1', 'Duplicate')
    expect(await screen.findByText('No feedback found')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('keeps the dialog and the reason when dismissing fails', async () => {
    dismissFeedback.mockRejectedValue(new Error('Only new feedback can be dismissed.'))
    render(<FeedbackPage />)
    const dialog = await openDismissDialog()
    await userEvent.type(dialog.getByLabelText('Reason (optional)'), 'Duplicate')

    await userEvent.click(dialog.getByRole('button', { name: 'Dismiss' }))

    expect(await dialog.findByText('Only new feedback can be dismissed.')).toBeInTheDocument()
    expect(dialog.getByLabelText('Reason (optional)')).toHaveValue('Duplicate')
  })

  it('does nothing when the dialog is cancelled', async () => {
    render(<FeedbackPage />)
    const dialog = await openDismissDialog()

    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

    expect(dismissFeedback).not.toHaveBeenCalled()
  })

  it('restores dismissed feedback and reloads', async () => {
    render(<FeedbackPage />)
    getFeedback.mockResolvedValue(pageOf(dismissed))
    await chooseStatus('Dismissed')
    expect(await screen.findByText('Dismissed: Duplicate')).toBeInTheDocument()
    getFeedback.mockResolvedValue(pageOf())

    await userEvent.click(screen.getByRole('button', { name: 'Restore' }))

    expect(restoreFeedback).toHaveBeenCalledWith('f2')
    expect(await screen.findByText('No feedback found')).toBeInTheDocument()
  })

  it('ignores a slow response for a filter that is no longer selected', async () => {
    let finishFirst: (page: Awaited<ReturnType<typeof getFeedback>>) => void = () => {}
    getFeedback.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve }))
    render(<FeedbackPage />)
    getFeedback.mockResolvedValue(pageOf(dismissed))
    await chooseStatus('Dismissed')
    await screen.findByText('Old report')

    finishFirst(pageOf(item))
    await Promise.resolve()

    expect(screen.queryByText('The timer never stops')).not.toBeInTheDocument()
    expect(screen.getByText('Old report')).toBeInTheDocument()
  })

  it('steps back when the page it is on has emptied', async () => {
    getFeedback.mockImplementation(async ({ offset }) =>
      offset === 0 ? { feedback: [item], totalCount: 26 } : { feedback: [], totalCount: 25 })
    render(<FeedbackPage />)
    await screen.findByText('The timer never stops')

    await userEvent.click(screen.getByRole('button', { name: 'Go to next page' }))

    await waitFor(() => expect(getFeedback).toHaveBeenCalledTimes(3))
    expect(getFeedback).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 0 }))
    expect(screen.getByText('The timer never stops')).toBeInTheDocument()
  })
})
