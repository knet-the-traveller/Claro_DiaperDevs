import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const url = "https://copilotstudio.microsoft.com/environments/Default-fedc412c-adc1-433d-bd3a-fbf1922bd7fb/bots/cr746_studentSupportServiceDesk/webchat?__version__=2";
    const res = await fetch(url);
    let html = await res.text();

    // Rewrite relative links to absolute links pointing to copilotstudio.microsoft.com
    html = html.replace(/href="\/manifest\.json"/g, 'href="https://copilotstudio.microsoft.com/manifest.json"');
    html = html.replace(/href="\/favicon\.ico\?v=2"/g, 'href="https://copilotstudio.microsoft.com/favicon.ico?v=2"');
    html = html.replace(/href="\/favicon\.ico"/g, 'href="https://copilotstudio.microsoft.com/favicon.ico"');

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html',
      },
    });
  } catch (err) {
    return new Response("Error loading proxy: " + String(err), { status: 500 });
  }
}
