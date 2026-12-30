export const FeedbackStatus = {
    New: 0,
    Clustered: 1,
    Linked: 2,
    Dismissed: 3,
} as const;

export type FeedbackStatus = (typeof FeedbackStatus)[keyof typeof FeedbackStatus];

export const FeedbackStatusLabels: Record<FeedbackStatus, string> = {
    [FeedbackStatus.New]: 'New',
    [FeedbackStatus.Clustered]: 'Clustered',
    [FeedbackStatus.Linked]: 'Linked',
    [FeedbackStatus.Dismissed]: 'Dismissed',
};
