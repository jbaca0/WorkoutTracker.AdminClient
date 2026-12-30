import type { FeedbackStatus } from '../../Enums/FeedbackStatus';
import type { FeedbackType } from '../../Enums/FeedbackType';

export default interface Feedback {
    id: string;
    body: string;
    type: FeedbackType;
    screen: string | null;
    appVersion: string | null;
    platform: string | null;
    osVersion: string | null;
    createdAt: string;
    status: FeedbackStatus;
    userEmail: string | null;
    dismissReason: string | null;
}
