import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const query = '(health OR healthcare OR hospital OR clinic OR disease OR vaccination OR immunization OR maternal OR newborn OR medical) AND (Nigeria OR Nigerian)';
const healthTerms = [
  'health', 'healthcare', 'hospital', 'clinic', 'disease', 'vaccin',
  'immuniz', 'maternal', 'newborn', 'child health', 'medical', 'phc',
  'primary health', 'public health', 'ncdc', 'nhia', 'pharmaceutical',
];
const nigeriaTerms = ['nigeria', 'nigerian', 'abuja', 'lagos', 'kaduna', 'kano'];

const freshnessWindowDays = 30;
const freshnessCutoff = () => {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - freshnessWindowDays);
  return cutoff;
};

function classify(content: string) {
  const text = content.toLowerCase();
  const state = text.includes('kaduna') ? 'Kaduna' : text.includes('kano') ? 'Kano' : text.includes('lagos') ? 'Lagos' : 'National';
  const priority = ['emergency', 'crisis', 'outbreak', 'death', 'fatal', 'urgent'].some(word => text.includes(word)) ? 'high' :
    ['routine', 'maintenance', 'minor'].some(word => text.includes(word)) ? 'low' : 'medium';
  const category = text.includes('maternal') || text.includes('pregnant') || text.includes('child') ? 'RMNCAH' :
    text.includes('vaccine') || text.includes('immunization') ? 'Immunization' :
    text.includes('training') || text.includes('capacity') ? 'Capacity Building' :
    text.includes('insurance') || text.includes('health scheme') ? 'Contributory Health Insurance' :
    text.includes('phc') || text.includes('primary health') ? 'PHC Agenda' : 'Other Health Report';
  return { state, priority, category };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return new Response(JSON.stringify({ error: 'POST required' }), { status: 405, headers: {...corsHeaders, 'Content-Type': 'application/json'} });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const newsApiKey = Deno.env.get('NEWS_API_KEY');
  const authHeader = request.headers.get('Authorization');
  if (!newsApiKey || !authHeader) return new Response(JSON.stringify({ error: 'News sync is not configured' }), { status: 503, headers: {...corsHeaders, 'Content-Type': 'application/json'} });

  const authClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') || serviceKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await authClient.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401, headers: {...corsHeaders, 'Content-Type': 'application/json'} });

  const from = freshnessCutoff().toISOString();
  const response = await fetch(`https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&from=${encodeURIComponent(from)}&apiKey=${newsApiKey}&pageSize=50&sortBy=publishedAt&language=en`);
  const payload = await response.json();
  if (!response.ok || payload.status !== 'ok') return new Response(JSON.stringify({ error: 'News provider unavailable' }), { status: 502, headers: {...corsHeaders, 'Content-Type': 'application/json'} });

  const adminClient = createClient(supabaseUrl, serviceKey);
  const cutoff = freshnessCutoff().getTime();
  const articles = payload.articles
    .filter((article: any) => {
      const publishedAt = Date.parse(article.publishedAt || '');
      const text = `${article.title || ''} ${article.description || ''}`.toLowerCase();
      const isHealth = healthTerms.some(term => text.includes(term));
      const isNigeriaRelated = nigeriaTerms.some(term => text.includes(term));
      return article.title && article.url && isHealth && isNigeriaRelated && Number.isFinite(publishedAt) && publishedAt >= cutoff && publishedAt <= Date.now();
    })
    .map((article: any) => {
      const description = article.description || 'No description available';
      const classification = classify(`${article.title} ${description}`);
      return {
        title: article.title,
        description,
        source: article.source?.name || 'News source',
        date: new Date(article.publishedAt).toISOString().slice(0, 10),
        category: classification.category,
        state: classification.state,
        priority: classification.priority,
        type: 'news',
        link: article.url,
        status: 'approved',
      };
    });

  for (const article of articles) {
    const { data: existing } = await adminClient.from('news').select('id').eq('link', article.link).maybeSingle();
    const result = existing
      ? await adminClient.from('news').update({...article, updated_at: new Date().toISOString()}).eq('id', existing.id)
      : await adminClient.from('news').insert(article);
    if (result.error) console.error('Unable to persist article', result.error.message);
  }

  return new Response(JSON.stringify({ articles: articles.map((article: any) => ({...article, id: `live-${btoa(article.link).replaceAll('/', '_').slice(0, 48)}`})) }), { headers: {...corsHeaders, 'Content-Type': 'application/json'} });
});
