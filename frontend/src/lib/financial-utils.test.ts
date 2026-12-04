import { describe, it, expect } from "vitest";
import {
  computeKPIs,
  computeMonthlyData,
  deriveReportingPeriod,
  formatCurrency,
  formatPercent,
} from "@/lib/financial-utils";
import type { FinancialMovement } from "@/lib/financial-types";

describe("computeKPIs", () => {
  it("calculates totals and profit values", () => {
    const sampleMovements: FinancialMovement[] = [
      {
        create_date: "2024-01-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2024-01-15",
        amount: 250,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
      {
        create_date: "2024-02-01",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2C",
      },
    ];

    const metrics = computeKPIs(sampleMovements);
    expect(metrics).toEqual({
      totalIncome: 1500,
      totalOutcome: 250,
      profit: 1250,
      profitPercent: (1250 / 1500) * 100,
    });
  });

  it("computes KPIs for empty movements", () => {
    const kpis = computeKPIs([]);
    expect(kpis.totalIncome).toBe(0);
    expect(kpis.totalOutcome).toBe(0);
    expect(kpis.profit).toBe(0);
    expect(kpis.profitPercent).toBe(0);
  });

  it("returns 0 profitPercent when there is no income", () => {
    const onlyOutcomes: FinancialMovement[] = [
      {
        create_date: "2024-03-05",
        amount: 350,
        operation_type: "outcome",
        category: "operational",
        business_type: "B2B",
      },
    ];

    const metrics = computeKPIs(onlyOutcomes);
    expect(metrics.profitPercent).toBe(0);
  });

  it("computes KPIs with income and outcome (2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-06-15",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-20",
        amount: 400,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
    ];

    const kpis = computeKPIs(movements);
    expect(kpis.totalIncome).toBe(1000);
    expect(kpis.totalOutcome).toBe(400);
    expect(kpis.profit).toBe(600);
    expect(kpis.profitPercent).toBe(60);
  });
});

describe("computeMonthlyData", () => {
  it("returns chronological year-month points with aggregated totals", () => {
    const unsortedCrossYearMovements: FinancialMovement[] = [
      {
        create_date: "2026-01-08",
        amount: 300,
        operation_type: "income",
        category: "sales",
        business_type: "B2C",
      },
      {
        create_date: "2025-12-05",
        amount: 200,
        operation_type: "outcome",
        category: "operational",
        business_type: "B2B",
      },
      {
        create_date: "2025-12-03",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];
    const monthlyData = computeMonthlyData(unsortedCrossYearMovements);

    expect(monthlyData).toHaveLength(2);
    expect(monthlyData[0]).toEqual({
      month: "Dec 2025",
      income: 1000,
      outcome: 200,
      profitPercent: 80,
    });
    expect(monthlyData[1]).toEqual({
      month: "Jan 2026",
      income: 300,
      outcome: 0,
      profitPercent: 100,
    });
  });

  it("computes monthly data with zero income (guards division)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-06-15",
        amount: 500,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
    ];

    const monthly = computeMonthlyData(movements);
    expect(monthly).toHaveLength(1);
    expect(monthly[0].income).toBe(0);
    expect(monthly[0].outcome).toBe(500);
    expect(monthly[0].profitPercent).toBe(0);
  });

  it("computes monthly data for multiple months", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-05-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-15",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-20",
        amount: 200,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
    ];

    const monthly = computeMonthlyData(movements);
    expect(monthly).toHaveLength(2);
    expect(monthly[0].month).toBe("May 2026");
    expect(monthly[1].month).toBe("Jun 2026");
  });
});

describe("deriveReportingPeriod", () => {
  it("returns 'Loading...' when isLoading is true", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-06-15",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, true);
    expect(period).toBe("Loading...");
  });

  it("returns 'No transactions' for empty movements", () => {
    const period = deriveReportingPeriod([], false);
    expect(period).toBe("No transactions");
  });

  it("returns 'No transactions' for null movements", () => {
    const period = deriveReportingPeriod(null as any, false);
    expect(period).toBe("No transactions");
  });

  it("returns single month label for single-month data (Jun 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-06-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-15",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Jun 2026");
  });

  it("returns date range for two-year data (Dec 2025 – Nov 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2025-12-01",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-01-15",
        amount: 250,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
      {
        create_date: "2026-11-01",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2C",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Dec 2025 – Nov 2026");
  });

  it("returns date range for three-year unordered data (Mar 2024 – Jun 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-06-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2024-03-15",
        amount: 250,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
      {
        create_date: "2025-11-01",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2C",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Mar 2024 – Jun 2026");
  });

  it("handles January 1 date boundary (Jan 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-01-01",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Jan 2026");
  });

  it("handles January dates (Jan 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-01-15",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Jan 2026");
  });

  it("handles December dates (Dec 2025)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2025-12-15",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Dec 2025");
  });

  it("handles single transaction (May 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-05-20",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("May 2026");
  });

  it("returns date range for same year, multiple months (Feb 2026 – Nov 2026)", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-02-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-15",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-11-01",
        amount: 300,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Feb 2026 – Nov 2026");
  });

  it("handles unordered transactions across months", () => {
    const movements: FinancialMovement[] = [
      {
        create_date: "2026-11-01",
        amount: 300,
        operation_type: "outcome",
        category: "suppliers",
        business_type: "B2B",
      },
      {
        create_date: "2026-02-10",
        amount: 1000,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
      {
        create_date: "2026-06-15",
        amount: 500,
        operation_type: "income",
        category: "sales",
        business_type: "B2B",
      },
    ];

    const period = deriveReportingPeriod(movements, false);
    expect(period).toBe("Feb 2026 – Nov 2026");
  });
});

describe("formatters", () => {
  it("formats currency without decimals", () => {
    expect(formatCurrency(1234.56)).toBe("$1,235");
  });

  it("formats currency with thousands separator", () => {
    expect(formatCurrency(1000000)).toBe("$1,000,000");
  });

  it("formats percent to one decimal place", () => {
    expect(formatPercent(45.6789)).toBe("45.7%");
  });

  it("formats percent with one decimal", () => {
    expect(formatPercent(15.555)).toBe("15.6%");
  });

  it("formats zero percent", () => {
    expect(formatPercent(0)).toBe("0.0%");
  });
});
