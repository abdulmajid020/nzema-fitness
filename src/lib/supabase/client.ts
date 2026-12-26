import { createBrowserClient } from '@supabase/ssr';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isConfigured = Boolean(
  url &&
  key &&
  !url.includes('your-project-ref') &&
  !key.endsWith('...') &&
  url.startsWith('http')
);

export const supabase = isConfigured ? createBrowserClient(url, key) : null;
