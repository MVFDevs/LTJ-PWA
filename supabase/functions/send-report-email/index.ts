import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface SendReportEmailBody {
  to?: string;
  numeroReport?: string;
  obraNombre?: string;
  fecha?: string;
  filename?: string;
  pdfBase64?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY no configurada en Supabase Secrets." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = (await req.json()) as SendReportEmailBody;
    const to = body.to?.trim();
    const numeroReport = body.numeroReport?.trim();
    const obraNombre = body.obraNombre?.trim() ?? "Obra";
    const fecha = body.fecha?.trim() ?? "";
    const filename = body.filename?.trim() || `report-${numeroReport ?? "diario"}.pdf`;
    const pdfBase64 = body.pdfBase64?.trim();

    if (!to || !numeroReport || !pdfBase64) {
      return new Response(
        JSON.stringify({ error: "Faltan campos obligatorios (to, numeroReport, pdfBase64)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const from = Deno.env.get("RESEND_FROM") ?? "León Tribu Juda <onboarding@resend.dev>";

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Reporte Diario #${numeroReport} · ${obraNombre}`,
        html: `<p>Estimado/a,</p><p>Adjuntamos el <strong>Reporte Diario #${numeroReport}</strong> correspondiente a la obra <strong>${obraNombre}</strong>${fecha ? ` (${fecha})` : ""}.</p><p>Atentamente,<br/>León Tribu Juda · Transporte de Carga</p>`,
        attachments: [
          {
            filename,
            content: pdfBase64,
          },
        ],
      }),
    });

    const resendData = await resendRes.json();
    if (!resendRes.ok) {
      return new Response(
        JSON.stringify({ error: resendData?.message ?? "Error enviando correo con Resend." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, id: resendData?.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
