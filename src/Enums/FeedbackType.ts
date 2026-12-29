export const FeedbackType = {
    Bug: 0,
    Idea: 1,
    Other: 2,
} as const;

export type FeedbackType = (typeof FeedbackType)[keyof typeof FeedbackType];

export const FeedbackTypeLabels: Record<FeedbackType, string> = {
    [FeedbackType.Bug]: 'Bug',
    [FeedbackType.Idea]: 'Idea',
    [FeedbackType.Other]: 'Other',
};
