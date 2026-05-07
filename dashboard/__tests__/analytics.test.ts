import {
  pctChange,
  trendDirection,
  safeDivide,
  buildComparison,
  formatCurrency,
  formatChange,
  generateInsightText,
} from "../lib/analytics";

describe("pctChange", () => {
  it("returns correct positive percentage", () => {
    expect(pctChange(120, 100)).toBeCloseTo(20);
  });

  it("returns correct negative percentage", () => {
    expect(pctChange(80, 100)).toBeCloseTo(-20);
  });

  it("returns null when previous is 0", () => {
    expect(pctChange(100, 0)).toBeNull();
  });

  it("returns null when previous is null", () => {
    expect(pctChange(100, null)).toBeNull();
  });

  it("handles exact same values (0% change)", () => {
    expect(pctChange(100, 100)).toBeCloseTo(0);
  });
});

describe("trendDirection", () => {
  it("returns up for positive change", () => {
    expect(trendDirection(10)).toBe("up");
  });

  it("returns down for negative change", () => {
    expect(trendDirection(-10)).toBe("down");
  });

  it("returns flat for near-zero change", () => {
    expect(trendDirection(0)).toBe("flat");
    expect(trendDirection(0.3)).toBe("flat");
  });

  it("returns na for null", () => {
    expect(trendDirection(null)).toBe("na");
  });
});

describe("safeDivide", () => {
  it("divides correctly", () => {
    expect(safeDivide(100, 4)).toBe(25);
  });

  it("returns null when denominator is 0", () => {
    expect(safeDivide(100, 0)).toBeNull();
  });

  it("returns null when denominator is null", () => {
    expect(safeDivide(100, null)).toBeNull();
  });
});

describe("buildComparison", () => {
  it("calculates MoM change correctly", () => {
    const result = buildComparison(120, 100, [90, 95, 105]);
    expect(result.momChange).toBeCloseTo(20);
    expect(result.trend).toBe("up");
  });

  it("returns null momChange when previous is null", () => {
    const result = buildComparison(120, null, []);
    expect(result.momChange).toBeNull();
    expect(result.trend).toBe("na");
  });

  it("calculates 3-month average correctly", () => {
    const result = buildComparison(100, 90, [80, 90, 100]);
    expect(result.threeMonthAvg).toBeCloseTo(90);
  });

  it("handles empty history", () => {
    const result = buildComparison(100, 90, []);
    expect(result.threeMonthAvg).toBeNull();
    expect(result.vsThreeMonthAvg).toBeNull();
  });

  it("handles null current value", () => {
    const result = buildComparison(null, 100, [90, 95, 100]);
    expect(result.current).toBeNull();
    expect(result.momChange).toBeNull();
  });
});

describe("formatCurrency", () => {
  it("formats positive value", () => {
    expect(formatCurrency(1234.56)).toBe("$1,234.56");
  });

  it("formats zero", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("returns N/A for null", () => {
    expect(formatCurrency(null)).toBe("N/A");
  });
});

describe("formatChange", () => {
  it("formats positive change with plus sign", () => {
    expect(formatChange(12.3)).toBe("+12.3%");
  });

  it("formats negative change", () => {
    expect(formatChange(-5.1)).toBe("-5.1%");
  });

  it("formats zero change", () => {
    expect(formatChange(0)).toBe("+0.0%");
  });

  it("returns N/A for null", () => {
    expect(formatChange(null)).toBe("N/A");
  });
});

describe("generateInsightText", () => {
  it("generates insight text without crashing", () => {
    const text = generateInsightText({
      clientName:       "Acme Corp",
      monthLabel:       "May 2025",
      spend:            4200,
      reach:            31000,
      leadsChange:      12.3,
      roas:             3.1,
      threeMonthRoas:   2.8,
      topCampaignName:  "Lead Gen 2025",
      topCampaignLeads: 45,
      topCampaignCpl:   93.33,
    });

    expect(text).toContain("Acme Corp");
    expect(text).toContain("May 2025");
    expect(text).toContain("$4,200.00");
    expect(text).toContain("12.3%");
    expect(text).toContain("Lead Gen 2025");
  });

  it("handles null roas gracefully", () => {
    const text = generateInsightText({
      clientName:       "Test Client",
      monthLabel:       "May 2025",
      spend:            1000,
      reach:            5000,
      leadsChange:      null,
      roas:             null,
      threeMonthRoas:   null,
      topCampaignName:  null,
      topCampaignLeads: null,
      topCampaignCpl:   null,
    });

    expect(text).toContain("Test Client");
    expect(text).not.toContain("ROAS");
    expect(text).not.toContain("undefined");
  });
});
