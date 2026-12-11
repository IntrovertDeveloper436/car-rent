import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getUsersCollection,
  serializeUser,
} from "@/lib/db-collections";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePaginationParams,
} from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim();
  const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);

  const filter: Record<string, unknown> = { role: "CUSTOMER" };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  try {
    const users = await getUsersCollection();
    const [total, customerDocs] = await Promise.all([
      users.countDocuments(filter),
      users
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    const customerIds = customerDocs.map((u) => u._id);
    const bookings = await getBookingsCollection();
    const bookingCounts =
      customerIds.length > 0
        ? await bookings
            .aggregate<{
              _id: string;
              totalBookings: number;
              activeRentals: number;
            }>([
              { $match: { userId: { $in: customerIds } } },
              {
                $group: {
                  _id: { $toString: "$userId" },
                  totalBookings: { $sum: 1 },
                  activeRentals: {
                    $sum: { $cond: [{ $eq: ["$status", "ACTIVE"] }, 1, 0] },
                  },
                },
              },
            ])
            .toArray()
        : [];

    const countMap = new Map(bookingCounts.map((c) => [c._id, c]));

    return NextResponse.json({
      customers: customerDocs.map((u) => {
        const counts = countMap.get(u._id.toString());
        return {
          ...serializeUser(u),
          totalBookings: counts?.totalBookings || 0,
          activeRentals: counts?.activeRentals || 0,
        };
      }),
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Admin customers error:", error);
    return NextResponse.json(
      { error: "Failed to load customers." },
      { status: 500 }
    );
  }
}
