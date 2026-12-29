import type DismissFeedbackRequest from '../DataTransferObjects/Requests/DismissFeedbackRequest';
import type FeedbackListResponse from '../DataTransferObjects/Responses/FeedbackListResponse';
import Feedback from '../Domain/Feedback';
import type { FeedbackStatus } from '../Enums/FeedbackStatus';
import { BaseService } from './BaseService';

export interface GetFeedbackParams {
    status?: FeedbackStatus;
    limit: number;
    offset: number;
}

export class FeedbackService extends BaseService {
    public static async getFeedback(
        params: GetFeedbackParams
    ): Promise<{ feedback: Feedback[]; totalCount: number }> {
        const query = new URLSearchParams({
            limit: String(params.limit),
            offset: String(params.offset),
        });
        if (params.status !== undefined) query.set('status', String(params.status));

        const response = await this.fetchFromServer<FeedbackListResponse>(`/admin/feedback?${query}`);
        return {
            feedback: response.feedback.map(Feedback.FromData),
            totalCount: response.totalCount,
        };
    }

    public static async dismissFeedback(id: string, reason: string): Promise<void> {
        const request: DismissFeedbackRequest = { reason: reason.trim() || undefined };
        await this.fetchFromServer(`/admin/feedback/${id}/dismiss`, request);
    }

    public static async restoreFeedback(id: string): Promise<void> {
        await this.fetchFromServer(`/admin/feedback/${id}/restore`, undefined, 'POST');
    }
}
