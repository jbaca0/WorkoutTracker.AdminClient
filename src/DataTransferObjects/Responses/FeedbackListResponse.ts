import type Feedback from '../Common/Feedback';

export default interface FeedbackListResponse {
    feedback: Feedback[];
    totalCount: number;
}
