export interface BrandingInfo {
    instanceId: string;
    slug: string;
    name: string;
    color: string;
    logoUrl: string | null;
    faviconUrl: string | null;
    footerText: string | null;
    isWhiteLabel: boolean;
}
export declare class BrandingStore {
    info: BrandingInfo;
    loaded: boolean;
    /** `url` : endpoint complet renvoyant un BrandingInfo (ex. `${API}/api/branding`). */
    load(url: string): Promise<void>;
    private applyBranding;
    get brandName(): string;
    get isWhiteLabel(): boolean;
    get primaryColor(): string;
    get logoUrl(): string | null;
    get footerText(): string | null;
}
export declare const brandingStore: BrandingStore;
