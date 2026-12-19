export const AGREEMENT_HEADER = {
  recipientTitle: "To,",
  agencyName: "Turbo Drive Yourself",
  agencyAddress: "Near Station Square, Balasore, Odisha, 756001",
  jurisdiction: "Baleshwar",
} as const;

export const AGREEMENT_CLAUSES: readonly string[] = [
  "I am taking the vehicle from the respective Owner as per RC on hire basis through the agency of Turbo Drive Yourself.",
  "If any incident/accident happens then I will be responsible to the respective vehicle owner. The role and responsibility of Turbo Drive Yourself agency is confined only to act as a connecting link between the vehicle owner and me.",
  "For any kind of loss or damage caused to the vehicle will be borne by me and this agency will not be responsible. When the vehicle is under my custody, if any fine or penalty due to the misutilization of the vehicle, violation of traffic rules is found then it will be payable by the undersigned to the owner.",
  "If the vehicle is seized by police or any other department for any violation of rules, I will provide the IDV value of the said vehicle to the respective Owner as per RC.",
  "I promise that I will not sub-rent the vehicle and will return the vehicle in the same condition as I have taken as rent. This agreement should not be sublet to third party at any circumstances.",
  "Any violation of the above clauses will not be entertained and legal proceedings if any will remain within the jurisdiction of Baleshwar only.",
];

export const RENTAL_FINE_RATES = {
  smokingInsideCar: 500,
  drinkAndDrive: 4000,
  dirtyingInterior: 1000,
  overspeedPerMinute: 200,
  overspeedLimitKmh: 80,
  lateFirstHour: 400,
  lateSecondHour: 300,
  lateThirdHourAndBeyond: 200,
} as const;

export const AGREEMENT_PENALTY_STATEMENTS: readonly string[] = [
  `₹${RENTAL_FINE_RATES.smokingInsideCar} fine for smoking inside a car.`,
  `Drink and drive ₹${RENTAL_FINE_RATES.drinkAndDrive.toLocaleString("en-IN")} fine.`,
  `A fine of ₹${RENTAL_FINE_RATES.dirtyingInterior.toLocaleString("en-IN")} will be imposed for dirtying the inside of the vehicle.`,
  `A fine of ₹${RENTAL_FINE_RATES.overspeedPerMinute} is imposed for every minute of driving at a speed exceeding ${RENTAL_FINE_RATES.overspeedLimitKmh} km/h.`,
  `If there is a delay in returning the vehicle, charges of ₹${RENTAL_FINE_RATES.lateFirstHour} for the first hour, ₹${RENTAL_FINE_RATES.lateSecondHour} for the second hour, and ₹${RENTAL_FINE_RATES.lateThirdHourAndBeyond} for the third hour will apply; additionally, if the booking for that day is cancelled, the full amount must be paid.`,
];

export interface LateDelayBreakdown {
  overdueHours: number;
  firstHourFee: number;
  secondHourFee: number;
  thirdAndExtraHours: number;
  thirdAndExtraFee: number;
  totalLateFee: number;
}

/**
 * Calculates tiered late return delay fee:
 * - 1st hour: Rs. 400
 * - 2nd hour: Rs. 300
 * - 3rd hour (and each subsequent hour): Rs. 200/hr
 */
export function calculateTieredLateReturnFee(
  expectedReturn: Date,
  actualReturn: Date
): LateDelayBreakdown {
  if (
    Number.isNaN(expectedReturn.getTime()) ||
    Number.isNaN(actualReturn.getTime()) ||
    actualReturn <= expectedReturn
  ) {
    return {
      overdueHours: 0,
      firstHourFee: 0,
      secondHourFee: 0,
      thirdAndExtraHours: 0,
      thirdAndExtraFee: 0,
      totalLateFee: 0,
    };
  }

  const overdueHours = Math.ceil(
    (actualReturn.getTime() - expectedReturn.getTime()) / (1000 * 60 * 60)
  );
  return calculateTieredLateReturnFeeFromHours(overdueHours);
}

export function calculateTieredLateReturnFeeFromHours(
  rawHours: number
): LateDelayBreakdown {
  const overdueHours = Math.max(0, Math.floor(rawHours));
  if (overdueHours === 0) {
    return {
      overdueHours: 0,
      firstHourFee: 0,
      secondHourFee: 0,
      thirdAndExtraHours: 0,
      thirdAndExtraFee: 0,
      totalLateFee: 0,
    };
  }

  const firstHourFee = RENTAL_FINE_RATES.lateFirstHour;
  const secondHourFee =
    overdueHours >= 2 ? RENTAL_FINE_RATES.lateSecondHour : 0;
  const thirdAndExtraHours = overdueHours >= 3 ? overdueHours - 2 : 0;
  const thirdAndExtraFee =
    thirdAndExtraHours * RENTAL_FINE_RATES.lateThirdHourAndBeyond;

  return {
    overdueHours,
    firstHourFee,
    secondHourFee,
    thirdAndExtraHours,
    thirdAndExtraFee,
    totalLateFee: firstHourFee + secondHourFee + thirdAndExtraFee,
  };
}

export function getDefault12HourPrice(pricePerDay: number): number {
  const daily = Math.max(0, Number(pricePerDay) || 0);
  if (daily === 0) return 0;
  // Standard 12-hour package defaults to 65% of daily rate rounded to nearest ₹50
  return Math.max(1, Math.round((daily * 0.65) / 50) * 50);
}

export function isSameDayInIST(pickupDate: Date, now: Date = new Date()): boolean {
  if (Number.isNaN(pickupDate.getTime()) || Number.isNaN(now.getTime())) {
    return false;
  }
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(now) >= fmt.format(pickupDate);
}
