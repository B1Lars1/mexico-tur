// Falske svar fra Claude Messages API for testene (scripts/test.js og nettlesertesten).
// Formen følger dokumentasjonen for web_search_20250305: server_tool_use, web_search_tool_result med
// encrypted_content, tekst med citations (web_search_result_location) og usage.server_tool_use.
// Ekte API er ikke testet herfra (miljøet slipper ikke gjennom api.anthropic.com).
'use strict';

// Gjør et ferdig svar om til SSE-hendelser slik API-et strømmer dem
function sseEvents(msg) {
  const ev = [];
  const { content, stop_reason, usage } = msg;
  ev.push({ type: 'message_start', message: { id: msg.id || 'msg_test', type: 'message', role: 'assistant', model: msg.model || 'claude-haiku-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: usage.input_tokens || 0, cache_creation_input_tokens: usage.cache_creation_input_tokens || 0, cache_read_input_tokens: usage.cache_read_input_tokens || 0, output_tokens: 1 } } });
  ev.push({ type: 'ping' });
  content.forEach((b, index) => {
    if (b.type === 'text') {
      ev.push({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } });
      // Teksten i to biter, så sammensettingen testes
      const half = Math.ceil(b.text.length / 2);
      [b.text.slice(0, half), b.text.slice(half)].filter(Boolean).forEach((t) => ev.push({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: t } }));
      (b.citations || []).forEach((c) => ev.push({ type: 'content_block_delta', index, delta: { type: 'citations_delta', citation: c } }));
    } else if (b.type === 'tool_use' || b.type === 'server_tool_use') {
      ev.push({ type: 'content_block_start', index, content_block: { type: b.type, id: b.id, name: b.name, input: {} } });
      const j = JSON.stringify(b.input);
      [j.slice(0, 5), j.slice(5)].filter(Boolean).forEach((p) => ev.push({ type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: p } }));
    } else if (b.type === 'thinking') {
      ev.push({ type: 'content_block_start', index, content_block: { type: 'thinking', thinking: '', signature: '' } });
      ev.push({ type: 'content_block_delta', index, delta: { type: 'thinking_delta', thinking: b.thinking } });
      ev.push({ type: 'content_block_delta', index, delta: { type: 'signature_delta', signature: b.signature } });
    } else {
      ev.push({ type: 'content_block_start', index, content_block: b }); // resultatblokker kommer hele
    }
    ev.push({ type: 'content_block_stop', index });
  });
  ev.push({ type: 'message_delta', delta: { stop_reason, stop_sequence: null }, usage: { output_tokens: usage.output_tokens || 0, ...(usage.server_tool_use ? { server_tool_use: usage.server_tool_use } : {}) } });
  ev.push({ type: 'message_stop' });
  return ev;
}
const sseText = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');

// Et søk med to treff og et svar med kilder
const SEARCH_ID = 'srvtoolu_01TestSearch';
const RESULT = {
  type: 'web_search_tool_result',
  tool_use_id: SEARCH_ID,
  content: [
    { type: 'web_search_result', url: 'https://www.eater.com/maps/best-coffee-mexico-city', title: 'The Best Coffee Shops in Mexico City - Eater', encrypted_content: 'EqgfCioIARgBIiQ3YTAwMjY1Mi1mZjM5LTQ1NGUtODgxNC1kNjNjNTk1ZWI3Y==', page_age: 'October 2, 2026' },
    { type: 'web_search_result', url: 'https://guide.michelin.com/mx/es/ciudad-de-mexico/restaurantes', title: 'Guía MICHELIN Ciudad de México', encrypted_content: 'Ep8BCioIAhgBIiQyYjQ0OWJmZi1lNm==', page_age: null },
  ],
};
const CIT_EATER = { type: 'web_search_result_location', url: 'https://www.eater.com/maps/best-coffee-mexico-city', title: 'The Best Coffee Shops in Mexico City - Eater', encrypted_index: 'Eo8BCioIAhgBIiQyYjQ0OWJmZi1lNm..', cited_text: 'Café Nin in Roma Norte bakes some of the best pastries in the city…' };
const SEARCH_ANSWER = {
  stop_reason: 'end_turn',
  usage: { input_tokens: 9200, cache_read_input_tokens: 12000, cache_creation_input_tokens: 0, output_tokens: 380, server_tool_use: { web_search_requests: 1 } },
  content: [
    { type: 'server_tool_use', id: SEARCH_ID, name: 'web_search', input: { query: 'mejor café de especialidad Roma Norte 2026' } },
    RESULT,
    { type: 'text', text: '**Fra idéene deres**\n- Curva Café de Especialidad i Centro – Stine: «Kult kaffested i Centro.»\n\n**Andre forslag**\n- ' },
    { type: 'text', text: 'Café Nin i Roma Norte har noen av byens beste bakervarer', citations: [CIT_EATER] },
    { type: 'text', text: '.' },
  ],
};
// Søket ble brukt opp (feil kommer som blokk, ikke som HTTP-feil)
const MAX_USES_ANSWER = {
  stop_reason: 'end_turn',
  usage: { input_tokens: 500, output_tokens: 40, server_tool_use: { web_search_requests: 0 } },
  content: [
    { type: 'server_tool_use', id: 'srvtoolu_01Max', name: 'web_search', input: { query: 'x' } },
    { type: 'web_search_tool_result', tool_use_id: 'srvtoolu_01Max', content: { type: 'web_search_tool_result_error', error_code: 'max_uses_exceeded' } },
    { type: 'text', text: 'Fant lite fra gode kilder.' },
  ],
};
// Pause midt i et søk: svaret skal sendes tilbake uendret
const PAUSE_ANSWER = {
  stop_reason: 'pause_turn',
  usage: { input_tokens: 800, output_tokens: 30, server_tool_use: { web_search_requests: 1 } },
  content: [
    { type: 'text', text: 'Jeg sjekker åpningstidene.' },
    { type: 'server_tool_use', id: 'srvtoolu_01Pause', name: 'web_search', input: { query: 'Museo Tamayo horario' } },
  ],
};
const AFTER_PAUSE = {
  stop_reason: 'end_turn',
  usage: { input_tokens: 2000, output_tokens: 60, server_tool_use: { web_search_requests: 0 } },
  content: [
    { type: 'web_search_tool_result', tool_use_id: 'srvtoolu_01Pause', content: [{ type: 'web_search_result', url: 'https://www.museotamayo.org/visita', title: 'Visita – Museo Tamayo', encrypted_content: 'EpauseX==', page_age: null }] },
    { type: 'text', text: 'Museo Tamayo er åpent tirsdag–søndag', citations: [{ type: 'web_search_result_location', url: 'https://www.museotamayo.org/visita', title: 'Visita – Museo Tamayo', encrypted_index: 'Eidx==', cited_text: 'Martes a domingo de 10:00 a 18:00 h' }] },
    { type: 'text', text: ' fra kl. 10.' },
  ],
};
// Nettsøk og eget verktøy i samme runde: søket venter til verktøysvaret er sendt (stop_reason tool_use)
const MIXED_ANSWER = {
  stop_reason: 'tool_use',
  usage: { input_tokens: 700, output_tokens: 50 },
  content: [
    { type: 'server_tool_use', id: 'srvtoolu_01Mixed', name: 'web_search', input: { query: 'Café Nin horario' } },
    { type: 'tool_use', id: 'toolu_01Sok', name: 'sok_sted', input: { sporring: 'Café Nin', naer: 'Mexico by' } },
  ],
};
// Nettsøk er slått av for organisasjonen (Console): 400 før noe kjøres
const WEB_DISABLED = { type: 'error', error: { type: 'invalid_request_error', message: 'Web search is not enabled for this organization. An administrator can enable it in the Claude Console.' } };

// «Legg inn X som idé»: sok_sted, så foresla_endring med status ide og uten dato, så et kort svar
const tool = (id, name, input) => ({ stop_reason: 'tool_use', usage: { input_tokens: 600, cache_read_input_tokens: 12000, output_tokens: 60 }, content: [{ type: 'tool_use', id, name, input }] });
const said = (text) => ({ stop_reason: 'end_turn', usage: { input_tokens: 700, cache_read_input_tokens: 12000, output_tokens: 40 }, content: [{ type: 'text', text }] });
const IDEA_SEARCH = tool('toolu_01IdeSok', 'sok_sted', { sporring: "Pepe's Fish Tacos", naer: 'Puerto Escondido' });
const IDEA_PROPOSE = (stedId) => tool('toolu_01IdeNy', 'foresla_endring', { handling: 'legg_til', tittel: "Pepe's Fish Tacos", type: 'restaurant', status: 'ide', ...(stedId ? { sted_id: stedId } : {}) });
// Slik Haiku trolig gjorde det da Ben fikk «krever dato»: tomme felt fylt med «""»
const IDEA_PROPOSE_QUOTES = tool('toolu_01IdeQ', 'foresla_endring', { handling: 'legg_til', tittel: "Pepe's Fish Tacos", type: 'restaurant', dato: '""', tid: '""' });
const IDEA_DONE = said("Jeg har foreslått **Pepe's Fish Tacos** som idé i Puerto Escondido. Trykk «Lagre» for å legge den inn.");
// Google Maps-lenke: appen har lest lenken og gitt sted_id gm1
const LINK_PROPOSE = (id) => tool('toolu_01Lenke', 'foresla_endring', { handling: 'legg_til', sted_id: id || 'gm1', status: 'ide' });
const LINK_DONE = said('Foreslått som idé, med plassering fra Google Maps-lenken. Trykk «Lagre».');
const ASK_NAME = said('Lenken har bare plasseringen, ikke navnet. Hva heter stedet?');

// Kort lenke: eget kall med web_fetch (ikke strømmet). Formen følger dokumentasjonen for web_fetch_20250910;
// om Google faktisk gir denne siden til Anthropics henter, er ikke verifisert.
const fetched = (url, title, data) => ({ type: 'web_fetch_tool_result', tool_use_id: 'srvtoolu_01Fetch', content: { type: 'web_fetch_result', url, retrieved_at: '2026-12-17T08:00:00Z', content: { type: 'document', source: { type: 'text', media_type: 'text/plain', data }, title } } });
const fetchAnswer = (result, text) => ({ id: 'msg_fetch', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', usage: { input_tokens: 3100, output_tokens: 12 }, content: [{ type: 'server_tool_use', id: 'srvtoolu_01Fetch', name: 'web_fetch', input: { url: 'https://maps.app.goo.gl/Hj3ij3nfHSeUVBfe7?g_st=ic' } }, result, { type: 'text', text }] });
const BELLO_LONG = 'https://www.google.com/maps/place/Bello+Puerto+(Cocina+De+Mar)/@15.8622153,-97.0724181,17z/data=!4m6!3m5!1s0x85b8f1:0x7a9c!8m2!3d15.8622917!4d-97.0708218!16s';
const FETCH_OK = fetchAnswer(fetched(BELLO_LONG, 'Bello Puerto (Cocina De Mar) - Google Maps', 'Bello Puerto (Cocina De Mar)\nRestaurante de mariscos · Av. Pérez Gasga'), 'Bello Puerto (Cocina De Mar)');
// Bare tittel og kartbilde med center= (ingen lang lenke i teksten)
const FETCH_META = fetchAnswer(fetched('https://maps.app.goo.gl/Hj3ij3nfHSeUVBfe7?g_st=ic', 'Glou Glou · Google Maps', 'Glou Glou\nhttps://maps.google.com/maps/api/staticmap?center=15.8304659%2C-97.0419811&zoom=17'), 'Glou Glou');
// Samtykkesiden fra Google (EU): ingenting å lese
const FETCH_CONSENT = fetchAnswer(fetched('https://consent.google.com/m?continue=https://maps.app.goo.gl/x', 'Before you continue to Google', 'We use cookies and data to …'), 'ukjent');
const FETCH_ERROR = fetchAnswer({ type: 'web_fetch_tool_result', tool_use_id: 'srvtoolu_01Fetch', content: { type: 'web_fetch_tool_error', error_code: 'url_not_accessible' } }, 'ukjent');
// Modellen finner på noe i teksten, men det som ble hentet har ingenting: skal ikke brukes
const FETCH_INVENTED = fetchAnswer({ type: 'web_fetch_tool_result', tool_use_id: 'srvtoolu_01Fetch', content: { type: 'web_fetch_tool_error', error_code: 'unavailable' } }, 'Pepe\'s Fish Tacos, https://www.google.com/maps/place/Pepe/@15.86,-97.07,17z/data=!3d15.86!4d-97.07');
// Stedssøk uten treff i OSM: nettsøk med bydel og «address», så sok_sted med adressen
const ADDR_SEARCH = tool('toolu_01Adr', 'sok_sted', { sporring: 'Avenida Oaxaca, Brisas de Zicatela, Puerto Escondido', naer: 'Puerto Escondido' });
const WEB_FOUND = { stop_reason: 'tool_use', usage: { input_tokens: 5200, cache_read_input_tokens: 12000, output_tokens: 90, server_tool_use: { web_search_requests: 1 } }, content: [
  { type: 'server_tool_use', id: 'srvtoolu_01Pepe', name: 'web_search', input: { query: "Pepe's Fish Tacos Puerto Escondido Zicatela address" } },
  { type: 'web_search_tool_result', tool_use_id: 'srvtoolu_01Pepe', content: [{ type: 'web_search_result', url: 'https://www.puerto-escondido.mx/en/directory/restaurants/pepes-fish-tacos', title: "Pepe's Fish Tacos – Puerto Escondido", encrypted_content: 'EpepeX==', page_age: null }] },
  { type: 'text', text: "Fant Pepe's Fish Tacos på Av. Oaxaca i Brisas de Zicatela", citations: [{ type: 'web_search_result_location', url: 'https://www.puerto-escondido.mx/en/directory/restaurants/pepes-fish-tacos', title: "Pepe's Fish Tacos – Puerto Escondido", encrypted_index: 'Eidx2==', cited_text: 'Av. Oaxaca, Linda Vista, Brisas de Zicatela' }] },
  { type: 'tool_use', id: 'toolu_01Adr', name: 'sok_sted', input: { sporring: 'Avenida Oaxaca, Brisas de Zicatela, Puerto Escondido', naer: 'Puerto Escondido' } },
] };
const ADDR_PROPOSE = (stedId) => tool('toolu_01AdrNy', 'foresla_endring', { handling: 'legg_til', tittel: "Pepe's Fish Tacos", type: 'restaurant', status: 'ide', sted_id: stedId, notat: 'Fiske-tacos i Zicatela (kilde: puerto-escondido.mx).' });

module.exports = { FETCH_OK, FETCH_META, FETCH_CONSENT, FETCH_ERROR, FETCH_INVENTED, BELLO_LONG, ADDR_SEARCH, WEB_FOUND, ADDR_PROPOSE, sseEvents, sseText, SEARCH_ANSWER, MAX_USES_ANSWER, PAUSE_ANSWER, AFTER_PAUSE, MIXED_ANSWER, WEB_DISABLED, CIT_EATER, RESULT, IDEA_SEARCH, IDEA_PROPOSE, IDEA_PROPOSE_QUOTES, IDEA_DONE, LINK_PROPOSE, LINK_DONE, ASK_NAME };
