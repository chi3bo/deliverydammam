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

    // استخدام GEMINI_API_KEY بدلاً من LOVABLE_API_KEY
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    // Initialize Supabase client for logging
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get request metadata
    const userAgent = req.headers.get("user-agent") || null;
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : null;

    // تحميل الصورة المسجلة وتحويلها لـ base64
    let registeredImageBase64;
    try {
      const imageResponse = await fetch(registeredPhotoUrl);
      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch registered photo: ${imageResponse.status}`);
      }
      const imageBlob = await imageResponse.arrayBuffer();
      const base64String = btoa(String.fromCharCode(...new Uint8Array(imageBlob)));
      registeredImageBase64 = base64String;
    } catch (err) {
      console.error('Error fetching registered photo:', err);
      throw new Error('Could not fetch registered photo');
    }

    // استخراج base64 من الصورة الملتقطة (إزالة data:image/...;base64,)
    const capturedImageBase64 = capturedPhotoBase64.includes('base64,') 
      ? capturedPhotoBase64.split('base64,')[1]
      : capturedPhotoBase64;

    // استخدام Gemini API مباشرة
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a face verification system. Compare these two photos and determine if they show the SAME person.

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
}

The first image is the registered photo, the second is the live capture.`
                },
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: registeredImageBase64
                  }
                },
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: capturedImageBase64
                  }
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 500,
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Face verification service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Parse the JSON response from AI
    let result;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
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
        await supabase.from("face_verification_logs").insert({
          driver_id: driverId,
          success: isMatch,
          confidence: confidence,
          reason: reason,
          ip_address: ipAddress,
          user_agent: userAgent,
        });

        const { data: driver } = await supabase
          .from("drivers")
          .select("school_id, user_id")
          .eq("id", driverId)
          .single();

        if (driver?.school_id) {
          let driverName = "سائق";
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", driver.user_id)
              .single();
            driverName = profile?.full_name || "سائق";
          }

          const { data: school } = await supabase
            .from("schools")
            .select("manager_id, name")
            .eq("id", driver.school_id)
            .single();

          if (school?.manager_id) {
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
          }
        }
      } catch (logError) {
        console.error("Failed to log verification or notify:", logError);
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
