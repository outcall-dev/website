import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/architecture', ...source.getPages().map(page => page.url)];
  return paths.map(path => ({ url: new URL(path, 'https://www.outcall.dev').href }));
}
