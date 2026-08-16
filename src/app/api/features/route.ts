import { NextRequest, NextResponse } from "next/server";
import { FeatureService } from "@/modules/features/services/feature.service";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get("storeId") || "store_delhi_01";
    const key = searchParams.get("key");

    if (key) {
      const state = await FeatureService.getEffectiveFeatureState(storeId, key);
      return NextResponse.json({ success: true, data: state });
    }

    const features = await FeatureService.getAllEffectiveFeatures(storeId);
    return NextResponse.json({ success: true, data: features });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to retrieve features" },
      { status: 500 }
    );
  }
}
