import { describe, expect, it } from 'vitest'
import type FeedbackData from '../DataTransferObjects/Common/Feedback'
import Feedback from '../Domain/Feedback'

const data: FeedbackData = {
  id: 'f1',
  body: 'The target column disappears',
  type: 0,
  screen: 'workout',
  appVersion: '1.0.0',
  platform: 'ios',
  osVersion: '18.2',
  createdAt: '2026-12-01T12:00:00.000Z',
  status: 3,
  userEmail: 'lifter@example.com',
  dismissReason: 'Duplicate',
}

describe('Feedback', () => {
  it('survives a round trip', () => {
    expect(Feedback.FromData(data).ToData()).toEqual(data)
  })

  it.each([
    ['workout', 'Workout'],
    ['general', 'General / not sure'],
    ['/some/new/area', '/some/new/area'],
    [null, 'Unknown'],
  ])('labels the area %s as %s', (screen, label) => {
    expect(Feedback.FromData({ ...data, screen }).AreaLabel).toBe(label)
  })

  it.each([
    [{}, 'App 1.0.0, iOS 18.2'],
    [{ appVersion: null }, 'iOS 18.2'],
    [{ platform: null, osVersion: null }, 'App 1.0.0'],
    [{ appVersion: null, platform: null, osVersion: null }, 'Unknown'],
  ])('describes the device given %o', (overrides, label) => {
    expect(Feedback.FromData({ ...data, ...overrides }).DeviceLabel).toBe(label)
  })
})
