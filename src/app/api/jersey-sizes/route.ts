import { NextResponse } from "next/server";
import { redis } from "@/lib/storage/redis";

// Survey 2 (Dec 2026): kid name, sport, shirt/pants size, jersey number, parent, email.
// Survey 1 answers stay in the old list; read them with ?survey=1.
const JERSEY_SIZES_KEY = "jersey_size_submissions_survey2";
const SURVEY1_KEY = "jersey_size_submissions";
const LEADS_KEY = "leads";
const ADMIN_PIN = process.env.ADMIN_PIN || "6886";

const cleanSize = (v: unknown) =>
  typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 40) : "";

export async function POST(request: Request) {
  if (!redis) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const {
      athleteName, sports, jerseySize, trackPantsSize,
      jerseyNumber, parentName, email,
    } = body;

    // Validate required fields
    if (!athleteName?.trim()) {
      return NextResponse.json({ error: "Athlete name is required" }, { status: 400 });
    }
    if (!Array.isArray(sports) || sports.length === 0) {
      return NextResponse.json({ error: "Select at least one sport" }, { status: 400 });
    }
    if (!cleanSize(jerseySize)) {
      return NextResponse.json({ error: "Shirt size is required" }, { status: 400 });
    }
    if (!cleanSize(trackPantsSize)) {
      return NextResponse.json({ error: "Pants size is required" }, { status: 400 });
    }
    if (typeof jerseyNumber !== "string" || !/^\d{1,2}$/.test(jerseyNumber)) {
      return NextResponse.json({ error: "Jersey number must be 0–99" }, { status: 400 });
    }
    if (!parentName?.trim() || !email?.trim()) {
      return NextResponse.json({ error: "Parent name and email are required" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const submission = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      athleteName: athleteName.trim().slice(0, 100),
      sports,
      jerseySize: cleanSize(jerseySize),
      trackPantsSize: cleanSize(trackPantsSize),
      jerseyNumber,
      parentName: parentName.trim().slice(0, 100),
      email: email.trim().toLowerCase(),
      timestamp: new Date().toISOString(),
    };

    // Store jersey size submission
    await redis.lpush(JERSEY_SIZES_KEY, JSON.stringify(submission));

    // Also store as a lead for the leads dashboard
    const lead = {
      id: submission.id,
      email: submission.email,
      name: submission.parentName,
      source: "jersey_sizes",
      context: `Jersey sizes (survey 2) — Kid: ${submission.athleteName}, Sports: ${submission.sports.join(", ")}, Jersey: ${submission.jerseySize}, Pants: ${submission.trackPantsSize}, Jersey #${submission.jerseyNumber}`,
      timestamp: submission.timestamp,
    };
    await redis.lpush(LEADS_KEY, JSON.stringify(lead));

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  if (!redis) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const pin = searchParams.get("pin");

  if (pin !== ADMIN_PIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const key = searchParams.get("survey") === "1" ? SURVEY1_KEY : JERSEY_SIZES_KEY;
    const raw = await redis.lrange(key, 0, -1);
    const submissions = raw.map((item: string | object) =>
      typeof item === "string" ? JSON.parse(item) : item
    );

    // Summary mode — size counts for placing the vendor order
    if (searchParams.get("summary") === "true") {
      const jerseyCount: Record<string, number> = {};
      const pantsCount: Record<string, number> = {};
      const sportCount: Record<string, number> = {};
      const numberOwners: Record<string, string[]> = {};

      for (const s of submissions) {
        const sub = s as {
          athleteName: string; jerseySize: string; trackPantsSize: string;
          sports: string[]; jerseyNumber?: string;
        };
        // Free-text sizes: group case-insensitively ("adult m" == "Adult M")
        const shirt = sub.jerseySize.toUpperCase();
        const pants = sub.trackPantsSize.toUpperCase();
        jerseyCount[shirt] = (jerseyCount[shirt] || 0) + 1;
        pantsCount[pants] = (pantsCount[pants] || 0) + 1;
        for (const sport of sub.sports || []) sportCount[sport] = (sportCount[sport] || 0) + 1;
        if (sub.jerseyNumber) (numberOwners[sub.jerseyNumber] ||= []).push(sub.athleteName);
      }
      // Numbers picked by more than one kid — sort these out before ordering
      const duplicateNumbers = Object.fromEntries(
        Object.entries(numberOwners).filter(([, names]) => names.length > 1)
      );

      return NextResponse.json({
        total: submissions.length,
        jerseySizes: jerseyCount,
        trackPantsSizes: pantsCount,
        bySport: sportCount,
        duplicateNumbers,
      }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    return NextResponse.json(submissions, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch submissions" }, { status: 500 });
  }
}
