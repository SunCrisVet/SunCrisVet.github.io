// Bucharest is UTC+02:00 on 3 December. Use the server clock so visitors in
// other time zones, and search crawlers, receive the same reopening date.
export const CLOSURE_END = Date.parse("2026-12-03T00:00:00+02:00");

export function expireClosure(html, now = Date.now()) {
  if (now < CLOSURE_END || !html.includes("<!-- temporary-closure:start -->")) return html;

  const restoreUrgentStrip = html.includes('<span class="meta-label">Program obișnuit</span>');
  html = html
    .replace(/\s*<!-- temporary-closure:start -->[\s\S]*?<!-- temporary-closure:end -->\s*/, "\n\n  ")
    .replace('<span class="meta-label">Program obișnuit</span>', '<span class="meta-label">Program</span>')
    .replace(/\s*<p class="closure-form-note"[^>]*>[\s\S]*?<\/p>/, "")
    .replace(
      "Trimite o cerere scurtă și te contactăm telefonic începând cu 3 decembrie, după reluarea activității.",
      "Trimite o cerere scurtă și te contactăm telefonic în timpul programului."
    )
    .replace(
      /<strong>Pentru situații urgente în perioada închiderii<\/strong>\s*<span>Consultațiile și tratamentele nu sunt disponibile în perioada 23 noiembrie–2 decembrie\. Pentru urgențe, contactează un centru veterinar deschis\.<\/span>/,
      '<strong>Pentru situații urgente</strong>\n          <span>În timpul programului, sună la <a href="tel:+40723603355">0723 603 355</a>. Formularul nu este monitorizat permanent. Pentru urgențe veterinare în afara programului de lucru, vă rugăm să vă adresați unei unități veterinare cu program permanent.</span>'
    );

  if (restoreUrgentStrip) {
    html = html.replace(
      '<header class="site-header">',
      '<div class="notice" role="note"><span>Pentru situații urgente în timpul programului</span><a href="tel:+40723603355">Sună înainte de deplasare: 0723 603 355</a></div>\n\n  <header class="site-header">'
    );
  }
  return html;
}

export const HOLIDAY_START = Date.parse("2026-12-30T00:00:00+02:00");
export const HOLIDAY_END = Date.parse("2027-01-03T00:00:00+02:00");

export function applyHolidayHours(html, now = Date.now()) {
  if (now < HOLIDAY_START || now >= HOLIDAY_END) return html;
  const message = '<strong>Program de Anul Nou</strong><p>30 decembrie 2026: <strong>09:00–14:00</strong> · 31 decembrie 2026, 1 și 2 ianuarie 2027: <strong>închis</strong>.</p>';
  html = html.replace(/(<aside class="hours-notice"[\s\S]*?<\/aside>)/,
    '$1\n<aside class="hours-notice" id="program-sarbatori" aria-label="Program de sărbători"><div>' + message + '</div></aside>');
  html = html.replace(/(<div class="hours-contact">)/, '$1' + message);
  html = html.replace(/(<span class="meta-label">)Program(<\/span>)/, '$1Program obișnuit$2');
  return html.replace(/(<script type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (_, start, json, end) => {
    const data = JSON.parse(json);
    const visit = value => {
      if (!value || typeof value !== 'object') return;
      if (value['@type'] === 'VeterinaryCare') value.specialOpeningHoursSpecification = [
        {'@type':'OpeningHoursSpecification', validFrom:'2026-12-30', validThrough:'2026-12-30', opens:'09:00', closes:'14:00'},
        {'@type':'OpeningHoursSpecification', validFrom:'2026-12-31', validThrough:'2027-01-02', opens:'00:00', closes:'00:00'}
      ];
      Object.values(value).forEach(item => { if (typeof item === 'object') visit(item); });
    };
    visit(data);
    return start + JSON.stringify(data) + end;
  });
}

export async function onRequest(context) {
  const response = await context.next();
  const headers = new Headers(response.headers);
  const hostname = new URL(context.request.url).hostname.toLowerCase();

  if (hostname.endsWith(".pages.dev")) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  let body = response.body;
  if (context.request.method === "GET" && headers.get("Content-Type")?.includes("text/html")) {
    const originalHtml = await response.text();
    body = applyHolidayHours(expireClosure(originalHtml));
    headers.delete("Content-Length");
    headers.delete("Content-Encoding");
    if (originalHtml.includes("<!-- temporary-closure:start -->") || originalHtml.includes('class="hours-notice"')) {
      // Do not let a browser reuse a pre-reopening page after the deadline.
      headers.set("Cache-Control", "no-cache, must-revalidate");
      headers.delete("ETag");
      headers.delete("Last-Modified");
    }
  }

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
