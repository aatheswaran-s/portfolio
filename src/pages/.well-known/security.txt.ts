/**
 * /.well-known/security.txt (RFC 9116). Contact + expiry live in src/data/site.ts; the Canonical URL follows
 * the `site` domain in astro.config.mjs. scripts/check-dist.mjs warns 60 days before `Expires` passes.
 */
import type { APIRoute } from 'astro';
import { site, securityTxt } from '../../data/site';

export const GET: APIRoute = ({ site: siteUrl }) => {
  const canonical = new URL('/.well-known/security.txt', siteUrl).href;
  const body = [
    `# Found something? Thank you. Email me and I'll reply.`,
    `Contact: mailto:${site.email}`,
    `Expires: ${securityTxt.expires}`,
    `Preferred-Languages: ${securityTxt.preferredLanguages}`,
    `Canonical: ${canonical}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
