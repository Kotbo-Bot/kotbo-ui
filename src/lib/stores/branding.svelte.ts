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

const DEFAULT_BRANDING: BrandingInfo = {
  instanceId: '__default__',
  slug: 'default',
  name: 'Kotbo',
  color: '#5865F2',
  logoUrl: null,
  faviconUrl: null,
  footerText: null,
  isWhiteLabel: false,
};

export class BrandingStore {
  info = $state<BrandingInfo>(DEFAULT_BRANDING);
  loaded = $state(false);

  /** `url` : endpoint complet renvoyant un BrandingInfo (ex. `${API}/api/branding`). */
  async load(url: string) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        this.info = data;
        this.applyBranding(data);
      }
    } catch (err) {
      console.warn('Failed to load branding:', err);
    } finally {
      this.loaded = true;
    }
  }

  private applyBranding(branding: BrandingInfo) {
    if (branding.color && branding.color !== DEFAULT_BRANDING.color) {
      document.documentElement.style.setProperty('--brand-color', branding.color);
    }
    if (branding.faviconUrl) {
      const link =
        (document.querySelector("link[rel*='icon']") as HTMLLinkElement | null) ?? document.createElement('link');
      link.type = 'image/x-icon';
      link.rel = 'shortcut icon';
      link.href = branding.faviconUrl;
      document.head.appendChild(link);
    }
    if (branding.name && branding.name !== DEFAULT_BRANDING.name) {
      document.title = `${branding.name} Dashboard`;
    }
  }

  get brandName() { return this.info.name; }
  get isWhiteLabel() { return this.info.isWhiteLabel; }
  get primaryColor() { return this.info.color; }
  get logoUrl() { return this.info.logoUrl; }
  get footerText() { return this.info.footerText; }
}

export const brandingStore = new BrandingStore();
