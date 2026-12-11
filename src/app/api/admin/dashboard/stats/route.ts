import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  getUsersCollection,
} from "@/lib/db-collections";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  try {
    const [carsCol, usersCol, bookingsCol] = await Promise.all([
      getCarsCollection(),
      getUsersCollection(),
      getBookingsCollection(),
    ]);

    const [
      totalCars,
      availableCars,
      totalCustomers,
      pendingRequests,
      approvedBookings,
      activeRentals,
      completedRentals,
      revenueAgg,
    ] = await Promise.all([
      carsCol.countDocuments({ isDeleted: { $ne: true } }),
      carsCol.countDocuments({
        isDeleted: { $ne: true },
        availabilityStatus: "AVAILABLE",
      }),
      usersCol.countDocuments({ role: "CUSTOMER" }),
      bookingsCol.countDocuments({ status: "PENDING" }),
      bookingsCol.countDocuments({ status: "APPROVED" }),
      bookingsCol.countDocuments({ status: "ACTIVE" }),
      bookingsCol.countDocuments({ status: "COMPLETED" }),
      bookingsCol
        .aggregate<{ total: number }>([
          { $match: { status: "COMPLETED" } },
          {
            $group: {
              _id: null,
              total: {
                $sum: {
                  $ifNull: [
                    "$returnDetails.finalAmount",
                    "$pricing.totalAmount",
                  ],
                },
              },
            },
          },
        ])
        .toArray(),
    ]);

    return NextResponse.json({
      stats: {
        totalCars,
        availableCars,
        unavailableCars: Math.max(0, totalCars - availableCars),
        totalCustomers,
        pendingRequests,
        approvedBookings,
        activeRentals,
        completedRentals,
        totalRevenue: revenueAgg[0]?.total || 0,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard statistics." },
      { status: 500 }
    );
  }
}
