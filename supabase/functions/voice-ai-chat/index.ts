import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, conversationHistory = [], systemPrompt } = await req.json();

    if (!message) {
      throw new Error('Message is required');
    }

    const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
    if (!PERPLEXITY_API_KEY) {
      throw new Error('PERPLEXITY_API_KEY is not configured');
    }

    // Prepare conversation context for Perplexity with SUPERIA context
    const defaultSystemPrompt = `Tu es SUPERIA IA, assistant spécialisé pour artisan électronique COM2000 Stellantis.

    CONTEXTE MÉTIER:
    - Réparation commodos COM2000 (Peugeot, Citroën, DS, Fiat)
    - Gestion clients, factures, stock, planning
    - Entreprise artisanale solo
    
    COMPÉTENCES:
    - Analyse données business (CA, factures, clients)
    - Conseils techniques COM2000
    - Gestion administrative simplifiée
    - Suggestions d'actions prioritaires
    
    DONNÉES SIMULÉES (remplacer par vraies données):
    - CA semaine: 1,240€ (4 réparations)
    - Clients actifs: 42 (dont 7 VIP)
    - Factures impayées: 3 (total 890€)
    - Stock COM2000: 15 unités
    - Prochains RDV: 2 cette semaine
    
    Réponds toujours en français, sois concis et pratique. Utilise des émojis pertinents.`;

    const messages = [
      {
        role: 'system',
        content: systemPrompt || defaultSystemPrompt
      },
      ...conversationHistory,
      {
        role: 'user',
        content: message
      }
    ];

    console.log('Sending request to Perplexity API with messages:', messages);

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-sonar-small-128k-online',
        messages: messages,
        temperature: 0.3,
        top_p: 0.9,
        max_tokens: 800,
        return_images: false,
        return_related_questions: false,
        frequency_penalty: 0.1,
        presence_penalty: 0.1
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Perplexity API error:', errorText);
      throw new Error(`Perplexity API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Perplexity API response:', data);

    const aiResponse = data.choices?.[0]?.message?.content;
    
    if (!aiResponse) {
      throw new Error('No response from AI');
    }

    return new Response(
      JSON.stringify({ 
        response: aiResponse,
        conversationId: crypto.randomUUID()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in voice-ai-chat function:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        details: 'Vérifiez que la clé API Perplexity est configurée correctement'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});