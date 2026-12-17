import { source } from '@/lib/source';
import { notFound } from 'next/navigation';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/page';
import { getMDXComponents } from '@/components/mdx-components';
import type { Metadata } from 'next';

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      {page.data.description ? (
        <DocsDescription>{page.data.description}</DocsDescription>
      ) : null}
      <DocsBody>
        <MDX components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) return {};
  const parent = params.slug?.[0] === 'specs' && params.slug.length > 2
    ? source.getPage(params.slug.slice(0, 2)) : undefined;
  const title = parent ? `${page.data.title} — ${parent.data.title}` : page.data.title;
  const description = page.data.description || `${title}. Read the Outcall ${parent ? 'specification' : 'documentation'}.`;
  return {
    title,
    description,
    openGraph: { title, description, url: page.url },
    twitter: { card: 'summary', title, description },
  };
}
