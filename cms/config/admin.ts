import type { Core } from '@strapi/strapi';

// Where each kind of content appears on the website. Guides have no page of
// their own, so their preview opens the homepage.
const previewPath = async (uid: string, documentId?: string) => {
  if (uid === 'api::homepage.homepage' || uid === 'api::guide.guide') return '/';
  if (uid === 'api::trip.trip' && documentId) {
    const entry = await strapi.documents(uid).findOne({ documentId, status: 'draft', fields: ['slug'] });
    return entry?.slug ? `/hikes/${entry.slug}` : null;
  }
  return null;
};

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET')!,
  },
  apiToken: {
    salt: env('API_TOKEN_SALT')!,
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT')!,
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY')!,
  },
  preview: {
    enabled: true,
    config: {
      allowedOrigins: [env('CLIENT_URL')!],
      async handler(uid: string, { documentId, status }: { documentId?: string; status?: string }) {
        const path = await previewPath(uid, documentId);
        if (!path) return null;
        const query = new URLSearchParams({ path, secret: env('PREVIEW_SECRET')!, status: status ?? 'draft' });
        return `${env('CLIENT_URL')}/api/preview?${query}`;
      },
    },
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
    docLinks: env.bool('FLAG_DOC_LINKS', true),
  },
});

export default config;
