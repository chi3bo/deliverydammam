import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { registeredPhotoUrl, capturedPhotoBase64, driverId } = await req.json();

    if (!registeredPhotoUrl || !capturedPhotoBase64) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Initialize Supabase client for logging
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get request metadata
    const userAgent = req.headers.get("user-agent") || null;
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : null;

    // Use Gemini Pro for face comparison with vision capabilities
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a face verification system. Your job is to compare two photos and determine if they show the SAME person.

IMPORTANT RULES:
1. Focus on facial features: face shape, eyes, nose, mouth, eyebrows
2. Ignore differences in: lighting, angle, expression, background, image quality
3. Be reasonably lenient - same person can look slightly different in different photos
4. Return ONLY a JSON object with NO additional text

Response format (JSON only):
{
  "match": true/false,
  "confidence": 0-100,
  "reason": "brief explanation"
}`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Compare these two face photos and determine if they are the SAME PERSON. The first image is the registered photo, the second is the live capture."
              },
              {
                type: "image_url",
                image_url: { url: registeredPhotoUrl }
              },
              {
                type: "image_url",
                image_url: { url: capturedPhotoBase64 }
              }
            ]
          }
        ],
        max_tokens: 500,
        temperature: 0.1
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded, please try again later" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add credits" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Face verification service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Parse the JSON response from AI
    let result;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      // Default to a cautious response
      result = {
        match: false,
        confidence: 0,
        reason: "Could not verify face - please try again with clearer lighting"
      };
    }

    const isMatch = result.match === true;
    const confidence = result.confidence || 0;
    const reason = result.reason || "";

    // Log the verification attempt and notify school managers if driverId is provided
    if (driverId) {
      try {
        // Log the verification
        await supabase.from("face_verification_logs").insert({
          driver_id: driverId,
          success: isMatch,
          confidence: confidence,
          reason: reason,
          ip_address: ipAddress,
          user_agent: userAgent,
        });
        console.log("Verification logged for driver:", driverId);

        // Get driver info and school manager
        const { data: driver } = await supabase
          .from("drivers")
          .select("school_id, user_id")
          .eq("id", driverId)
          .single();

        if (driver?.school_id) {
          // Get driver name
          let driverName = "سائق";
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", driver.user_id)
              .single();
            driverName = profile?.full_name || "سائق";
          }

          // Get school manager
          const { data: school } = await supabase
            .from("schools")
            .select("manager_id, name")
            .eq("id", driver.school_id)
            .single();

          if (school?.manager_id) {
            // Create notification for school manager
            const notification = {
              user_id: school.manager_id,
              title: isMatch ? "✅ تحقق ناجح من السائق" : "❌ فشل تحقق السائق",
              message: isMatch 
                ? `تم التحقق من هوية السائق "${driverName}" بنجاح بنسبة ${confidence}%`
                : `فشل التحقق من هوية السائق "${driverName}" - ${reason}`,
              type: isMatch ? "success" : "error",
              data: {
                driver_id: driverId,
                driver_name: driverName,
                confidence: confidence,
                success: isMatch,
                verified_at: new Date().toISOString()
              }
            };

            await supabase.from("notifications").insert(notification);
            console.log("Notification sent to school manager:", school.manager_id);
          }
        }
      } catch (logError) {
        console.error("Failed to log verification or notify:", logError);
        // Don't fail the request if logging/notification fails
      }
    }

    return new Response(
      JSON.stringify({
        match: isMatch,
        confidence: confidence,
        reason: reason
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("verify-face error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
