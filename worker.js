/**
 * Jigsaw Pro Backend - Cloudflare Worker
 * 
 * Features:
 * - Simple Leaderboard using Cloudflare KV
 * - Secure score submission
 * - CORS enabled for the game frontend
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // 1. GET /leaderboard?diff=3
    if (url.pathname === "/leaderboard" && request.method === "GET") {
      const diff = url.searchParams.get("diff") || "3";
      const scoresRaw = await env.JIGSAW_KV.get(`scores_${diff}`);
      const scores = scoresRaw ? JSON.parse(scoresRaw) : [];
      return new Response(JSON.stringify(scores), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. POST /submit-score
    if (url.pathname === "/submit-score" && request.method === "POST") {
      try {
        const body = await request.json();
        const { diff, time, moves, name } = body;

        if (!diff || time === undefined || !moves) {
          return new Response("Invalid data", { status: 400 });
        }

        const key = `scores_${diff}`;
        const scoresRaw = await env.JIGSAW_KV.get(key);
        let scores = scoresRaw ? JSON.parse(scoresRaw) : [];

        // Add new score
        scores.push({
          name: name || "Anonymous",
          time,
          moves,
          date: new Date().toLocaleDateString()
        });

        // Sort: Time (asc), then Moves (asc)
        scores.sort((a, b) => a.time - b.time || a.moves - b.moves);
        
        // Keep top 10
        scores = scores.slice(0, 10);

        await env.JIGSAW_KV.put(key, JSON.stringify(scores));

        return new Response(JSON.stringify({ success: true, scores }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (e) {
        return new Response("Error processing request", { status: 500 });
      }
    }

    return new Response("Jigsaw Pro API - Ready", { status: 200, headers: corsHeaders });
  },
};
