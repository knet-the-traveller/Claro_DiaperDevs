import { NextResponse } from 'next/server';

async function handleProxy(request: Request, slug: string[], method: string) {
  try {
    const { searchParams } = new URL(request.url);
    const slugPath = slug.join('/');
    const search = searchParams.toString();
    const query = search ? `?${search}` : '';
    const targetUrl = `https://copilotstudio.microsoft.com/environments/${slugPath}${query}`;

    const headers = new Headers();
    const requestHeaders = request.headers;
    if (requestHeaders.get('user-agent')) {
      headers.set('user-agent', requestHeaders.get('user-agent')!);
    }
    if (requestHeaders.get('accept')) {
      headers.set('accept', requestHeaders.get('accept')!);
    }
    if (requestHeaders.get('accept-language')) {
      headers.set('accept-language', requestHeaders.get('accept-language')!);
    }
    if (requestHeaders.get('content-type')) {
      headers.set('content-type', requestHeaders.get('content-type')!);
    }

    const fetchOptions: RequestInit = {
      method,
      headers,
    };

    if (method !== 'GET' && method !== 'HEAD') {
      fetchOptions.body = await request.arrayBuffer();
    }

    const res = await fetch(targetUrl, fetchOptions);
    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('text/html')) {
      const data = await res.arrayBuffer();
      return new Response(data, {
        status: res.status,
        headers: {
          'Content-Type': contentType,
        },
      });
    }

    let html = await res.text();

    // Rewrite relative links to absolute links pointing to copilotstudio.microsoft.com
    html = html.replace(/href="\/manifest\.json"/g, 'href="https://copilotstudio.microsoft.com/manifest.json"');
    html = html.replace(/href="\/favicon\.ico\?v=2"/g, 'href="https://copilotstudio.microsoft.com/favicon.ico?v=2"');
    html = html.replace(/href="\/favicon\.ico"/g, 'href="https://copilotstudio.microsoft.com/favicon.ico"');

    return new Response(html, {
      status: res.status,
      headers: {
        'Content-Type': 'text/html',
      },
    });
  } catch (err) {
    return new Response("Error loading proxy: " + String(err), { status: 500 });
  }
}

export async function GET(request: Request, { params }: { params: { slug: string[] } }) {
  return handleProxy(request, params.slug, 'GET');
}

export async function POST(request: Request, { params }: { params: { slug: string[] } }) {
  return handleProxy(request, params.slug, 'POST');
}
