import type {
  FinancialMovement,
  KPIMetrics,
  MonthlyDataPoint,
} from "@/lib/financial-types";

export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  if (!movements || movements.length === 0) {
    return {
      totalIncome: 0,
      totalOutcome: 0,
      profit: 0,
      profitPercent: 0,
    };
  }

  const totalIncome = movements
    .filter((m) => m.operation_type === "income")
    .reduce((sum, m) => sum + m.amount, 0);

  const totalOutcome = movements
    .filter((m) => m.operation_type === "outcome")
    .reduce((sum, m) => sum + m.amount, 0);

  const profit = totalIncome - totalOutcome;
  const profitPercent =
    totalIncome > 0 ? (profit / totalIncome) * 100 : 0;

  return {
    totalIncome,
    totalOutcome,
    profit,
    profitPercent,
  };
}

export function computeMonthlyData(
  movements: FinancialMovement[]
): MonthlyDataPoint[] {
  if (!movements || movements.length === 0) {
    return [];
  }

  const monthlyMap = new Map<string, { income: number; outcome: number }>();

  movements.forEach((movement) => {
    const [year, month] = movement.create_date.split("-");
    const monthKey = `${year}-${month}`;

    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, { income: 0, outcome: 0 });
    }

    const data = monthlyMap.get(monthKey)!;
    if (movement.operation_type === "income") {
      data.income += movement.amount;
    } else {
      data.outcome += movement.amount;
    }
  });

  return Array.from(monthlyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([monthKey, data]) => {
      const profit = data.income - data.outcome;
      const profitPercent = data.income > 0 ? (profit / data.income) * 100 : 0;
      return {
        month: formatMonthYearLabel(monthKey),
        income: data.income,
        outcome: data.outcome,
        profitPercent,
      };
    });
}

export function formatCurrency(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function formatMonthYearLabel(yearMonthKey: string): string {
  const [yearText, monthText] = yearMonthKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  return new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

/**
 * Derives the reporting period from financial movements using ISO calendar dates.
 * Returns formatted period string (e.g., "Dec 2025 – Nov 2026" or "Jun 2026").
 * Returns "Loading..." during data fetch, "No transactions" for empty data.
 *
 * Rule 01 (Dashboard Header Sync): Dynamically derive period from actual data
 * using timezone-safe ISO date components, never label partial data as "Full Year".
 */
export function deriveReportingPeriod(
  movements: FinancialMovement[],
  isLoading?: boolean
): string {
  if (isLoading) {
    return "Loading...";
  }

  if (!movements || movements.length === 0) {
    return "No transactions";
  }

  // Parse ISO dates (YYYY-MM-DD) using string split to avoid timezone shifts
  const dates = movements.map((m) => {
    const [year, month] = m.create_date.split("-").slice(0, 2).map(Number);
    return { year, month };
  });

  // Find earliest and latest months
  const sortedDates = dates.sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month
  );

  const earliest = sortedDates[0];
  const latest = sortedDates[sortedDates.length - 1];

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const startLabel = `${monthNames[earliest.month - 1]} ${earliest.year}`;
  const endLabel = `${monthNames[latest.month - 1]} ${latest.year}`;

  // If single month or same month in same year
  if (
    earliest.year === latest.year &&
    earliest.month === latest.month
  ) {
    return startLabel;
  }

  return `${startLabel} – ${endLabel}`;
}
