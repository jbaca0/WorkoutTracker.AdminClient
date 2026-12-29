import type FeedbackData from '../DataTransferObjects/Common/Feedback';
import { FeedbackStatus } from '../Enums/FeedbackStatus';
import { FeedbackType } from '../Enums/FeedbackType';

/** Labels for the values MobileApp's FeedbackArea sends as `screen`. */
const AreaLabels: Record<string, string> = {
    workout: 'Workout',
    exercises: 'Exercises',
    plans: 'Plans',
    templates: 'Templates',
    history: 'History',
    home: 'Home',
    general: 'General / not sure',
};

const PlatformLabels: Record<string, string> = {
    ios: 'iOS',
    android: 'Android',
};

class Feedback {
    public Id: string;
    public Body: string;
    public Type: FeedbackType;
    public Screen: string | null;
    public AppVersion: string | null;
    public Platform: string | null;
    public OsVersion: string | null;
    public CreatedAt: Date;
    public Status: FeedbackStatus;
    public UserEmail: string | null;
    public DismissReason: string | null;

    constructor(data?: Partial<Feedback>) {
        this.Id = data?.Id ?? '';
        this.Body = data?.Body ?? '';
        this.Type = data?.Type ?? FeedbackType.Bug;
        this.Screen = data?.Screen ?? null;
        this.AppVersion = data?.AppVersion ?? null;
        this.Platform = data?.Platform ?? null;
        this.OsVersion = data?.OsVersion ?? null;
        this.CreatedAt = data?.CreatedAt ?? new Date();
        this.Status = data?.Status ?? FeedbackStatus.New;
        this.UserEmail = data?.UserEmail ?? null;
        this.DismissReason = data?.DismissReason ?? null;
    }

    /** The app area in words. A value this version doesn't know is shown as sent. */
    public get AreaLabel(): string {
        if (!this.Screen) return 'Unknown';
        return AreaLabels[this.Screen] ?? this.Screen;
    }

    /** For example "App 1.0.0, iOS 18.2". */
    public get DeviceLabel(): string {
        const platform = this.Platform && (PlatformLabels[this.Platform] ?? this.Platform);
        const parts = [
            this.AppVersion && `App ${this.AppVersion}`,
            [platform, this.OsVersion].filter(Boolean).join(' '),
        ];
        return parts.filter(Boolean).join(', ') || 'Unknown';
    }

    public static FromData(data: FeedbackData): Feedback {
        return new Feedback({
            Id: data.id,
            Body: data.body,
            Type: data.type,
            Screen: data.screen,
            AppVersion: data.appVersion,
            Platform: data.platform,
            OsVersion: data.osVersion,
            CreatedAt: new Date(data.createdAt),
            Status: data.status,
            UserEmail: data.userEmail,
            DismissReason: data.dismissReason,
        });
    }

    public ToData(): FeedbackData {
        return {
            id: this.Id,
            body: this.Body,
            type: this.Type,
            screen: this.Screen,
            appVersion: this.AppVersion,
            platform: this.Platform,
            osVersion: this.OsVersion,
            createdAt: this.CreatedAt.toISOString(),
            status: this.Status,
            userEmail: this.UserEmail,
            dismissReason: this.DismissReason,
        };
    }
}

export default Feedback;
