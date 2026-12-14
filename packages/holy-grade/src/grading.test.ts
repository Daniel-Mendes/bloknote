import { describe, it, expect } from "vitest";
import {
  french,
  yds,
  fb,
  hueco,
  uiaa,
  saxon,
  ewbank,
  scandinavian,
  polish,
  ukTech,
  ukAdj,
  ydsDanger,
  husler,
  schall,
  sac,
  frenchAlpinism,
  convertGrade,
  allScales,
  parseGrade,
  wi,
  mixed,
  dryTooling,
  aid,
  cleanAid,
} from "./index";

describe("Aid grades", () => {
  it("supports clean aid grades and aligns them with traditional aid", () => {
    expect(cleanAid.normalize("C1+")).toBe("C1+");
    expect(cleanAid.normalize("C1/2")).toBe("C1/C2");
    expect(convertGrade("C2", cleanAid, aid)).toBe("A2");
    expect(convertGrade("A3+", aid, cleanAid)).toBe("C3+");
  });
});

describe("Ice grades with +/- suffixes (issue #297)", () => {
  it("keeps suffixed ice grades as first-class grades", () => {
    expect(wi.normalize("WI5+")).toBe("WI5+");
    expect(wi.normalize("wi5-")).toBe("WI5-");
    expect(mixed.normalize("M5+")).toBe("M5+");
    expect(dryTooling.normalize("D7+")).toBe("D7+");
    // Unsuffixed grades are unchanged
    expect(wi.normalize("WI5")).toBe("WI5");
    // Slash grades canonicalize onto the lower + variant, and convert across the ice scales
    expect(mixed.normalize("M5/6")).toBe("M5+");
    expect(convertGrade("WI5+", wi, mixed)).toBe("M5+");
    expect(convertGrade("M5+", mixed, dryTooling)).toBe("D5+");
  });
});

describe("French <-> YDS", () => {
  // Ground truth equivalences across the difficulty spectrum.
  it.each([
    ["6a", "5.10a"],
    ["7a", "5.11d"],
    ["7c", "5.12d"],
    ["8a", "5.13b"],
    ["8b+", "5.14a"],
    ["9a", "5.14d"],
  ])("French %s <-> YDS %s", (frenchGrade, ydsGrade) => {
    expect(convertGrade(frenchGrade, french, yds)).toBe(ydsGrade);
    expect(convertGrade(ydsGrade, yds, french)).toBe(frenchGrade);
  });

  it("handles equivalent +/- notations in YDS", () => {
    expect(convertGrade("5.12+", yds, french)).toBe("7b+/c");
    expect(convertGrade("5.12c/d", yds, french)).toBe("7b+/c");
    expect(convertGrade("5.12+", yds, yds)).toBe("5.12c/d");
  });

  it("includes 5.11a/b and 5.11b/c with unique ranks in YDS", () => {
    expect(yds.gradeMapping.has("5.11a/b")).toBe(true);
    expect(yds.gradeMapping.has("5.11b/c")).toBe(true);
    expect(yds.gradeMapping.get("5.11a")).toBe(69);
    expect(yds.gradeMapping.get("5.11a/b")).toBe(70);
    expect(yds.gradeMapping.get("5.11b")).toBe(71);
    expect(yds.gradeMapping.get("5.11b/c")).toBe(72);
    expect(yds.gradeMapping.get("5.11c")).toBe(73);
    expect(yds.gradeMapping.get("5.11c/d")).toBe(74);
    expect(yds.gradeMapping.get("5.11d")).toBe(75);
  });
});

describe("Low YDS grades (issue #386)", () => {
  it("supports 5.0-5.2 with unique ranks below 5.3", () => {
    expect(yds.normalize("5.0")).toBe("5.0");
    expect(yds.normalize("5.1")).toBe("5.1");
    expect(yds.normalize("5.2")).toBe("5.2");
    expect(yds.normalize("5.1/2")).toBe("5.1/5.2");
    expect(yds.normalize("5.2/3")).toBe("5.2/5.3");
    expect(yds.gradeMapping.get("5.1")).toBeLessThan(yds.gradeMapping.get("5.2")!);
    expect(yds.gradeMapping.get("5.2")!).toBeLessThan(yds.gradeMapping.get("5.3")!);
    // Low-end grades convert monotonically to French
    expect(convertGrade("5.1", yds, french)).toBe("1c");
    expect(convertGrade("5.2", yds, french)).toBe("1c+");
  });
});

describe("Fontainebleau (FB) <-> Hueco (V-scale)", () => {
  it.each([
    ["7C", "V9"],
    ["8A", "V11"],
    ["8C", "V15"],
    ["9A", "V17"],
  ])("FB %s <-> Hueco %s", (fbGrade, huecoGrade) => {
    expect(convertGrade(fbGrade, fb, hueco)).toBe(huecoGrade);
    expect(convertGrade(huecoGrade, hueco, fb)).toBe(fbGrade);
  });
});

describe("Ewbank <-> French", () => {
  it.each([
    ["18", "6a"],
    ["22", "7a"],
    ["27", "7c"],
    ["29", "8a"],
    ["32", "8b+"],
    ["35", "9a"],
  ])("Ewbank %s <-> French %s", (ewbankGrade, frenchGrade) => {
    expect(convertGrade(ewbankGrade, ewbank, french)).toBe(frenchGrade);
    expect(convertGrade(frenchGrade, french, ewbank)).toBe(ewbankGrade);
  });
});

describe("French <-> UIAA", () => {
  it.each([
    ["6a", "6-"],
    ["7a", "7"],
    ["7c", "8+"],
    ["8a", "9"],
    ["8b+", "10"],
    ["9a", "11"],
  ])("French %s <-> UIAA %s", (frenchGrade, uiaaGrade) => {
    expect(convertGrade(frenchGrade, french, uiaa)).toBe(uiaaGrade);
    expect(convertGrade(uiaaGrade, uiaa, french)).toBe(frenchGrade);
  });

  it("handles Roman numerals via alternate names", () => {
    expect(convertGrade("VI-", uiaa, french)).toBe("6a");
    expect(convertGrade("VII", uiaa, french)).toBe("7a");
    expect(convertGrade("XI", uiaa, french)).toBe("9a");
  });
});

describe("French <-> Saxon", () => {
  it.each([
    ["6a", "VIIb"],
    ["7a", "IXa"],
    ["7c", "Xb"],
    ["8a", "XIa"],
    ["8b+", "XIc"],
    ["9a", "XIIc"],
  ])("French %s <-> Saxon %s", (frenchGrade, saxonGrade) => {
    expect(convertGrade(frenchGrade, french, saxon)).toBe(saxonGrade);
    expect(convertGrade(saxonGrade, saxon, french)).toBe(frenchGrade);
  });
});

describe("French <-> Scandinavian", () => {
  it.each([
    ["6a", "6-"],
    ["7a", "7+"],
    ["7c", "8+"],
    ["8a", "9-"],
    ["8b+", "9+"],
    ["9a", "10"],
  ])("French %s <-> Scandinavian %s", (frenchGrade, scandGrade) => {
    expect(convertGrade(frenchGrade, french, scandinavian)).toBe(scandGrade);
    expect(convertGrade(scandGrade, scandinavian, french)).toBe(frenchGrade);
  });
});

describe("French <-> Polish", () => {
  it.each([
    ["6a", "VI-"],
    ["7a", "VI.3"],
    ["7c", "VI.4+"],
    ["8a", "VI.5+"],
    ["8b+", "VI.6+"],
    ["9a", "VI.8"],
  ])("French %s <-> Polish %s", (frenchGrade, polishGrade) => {
    expect(convertGrade(frenchGrade, french, polish)).toBe(polishGrade);
    expect(convertGrade(polishGrade, polish, french)).toBe(frenchGrade);
  });
});

describe("UKAdj <-> YDSDanger", () => {
  it.each([
    ["D", "G"],
    ["VD", "G/PG"],
    ["HVS", "PG/PG-13"],
    ["E1", "PG-13"],
    ["E6", "R/X"],
    ["E9", "X"],
  ])("UKAdj %s <-> YDSDanger %s", (ukGrade, ydsDangerGrade) => {
    expect(convertGrade(ukGrade, ukAdj, ydsDanger)).toBe(ydsDangerGrade);
    expect(convertGrade(ydsDangerGrade, ydsDanger, ukAdj)).toBe(ukGrade);
  });

  it("handles alternate spellings for YDS Danger", () => {
    expect(convertGrade("PG13", ydsDanger, ukAdj)).toBe("E1");
    expect(convertGrade("RX", ydsDanger, ukAdj)).toBe("E6");
    expect(convertGrade("R-X", ydsDanger, ukAdj)).toBe("E6");
  });
});

describe("French <-> UK Technical", () => {
  it.each([
    ["6a+", "5b"],
    ["6b+", "5c"],
    ["7a", "6a"],
    ["7b", "6b"],
    ["7c+", "6c"],
    ["8a+", "7a"],
    ["8c", "7b"],
  ])("French %s <-> UKTech %s", (frenchGrade, ukTechGrade) => {
    expect(convertGrade(frenchGrade, french, ukTech)).toBe(ukTechGrade);
    expect(convertGrade(ukTechGrade, ukTech, french)).toBe(frenchGrade);
  });
});

describe("Via ferrata: Hüsler <-> Schall", () => {
  it.each([
    ["1", "F"],
    ["1+/2", "F/PD"],
    ["2", "PD"],
    ["2+/3", "PD/AD"],
    ["3", "AD"],
    ["3+/4", "AD/D"],
    ["4", "D"],
    ["4+/5", "D/TD"],
    ["5", "TD"],
    ["5+/6", "TD/ED"],
    ["6", "ED"],
  ])("Hüsler %s <-> Schall %s", (huslerGrade, schallGrade) => {
    expect(convertGrade(huslerGrade, husler, schall)).toBe(schallGrade);
    expect(convertGrade(schallGrade, schall, husler)).toBe(huslerGrade);
  });

  it("accepts OSM's numeric via_ferrata_scale form, kept as the canonical bare number (issue #397)", () => {
    expect(husler.normalize("3")).toBe("3");
    expect(husler.normalize("K3")).toBe("3");
    expect(convertGrade("3", husler, schall)).toBe("AD");
    expect(convertGrade("via_ferrata_scale=6".split("=")[1]!, husler, schall)).toBe("ED");
  });

  it("covers the full ladder of +/- grades and transitions (issue #397)", () => {
    // K0- < K0 < K0+ < K0+/K1 < K1- < K1 < K1+ < K1+/K2 < ... < K6
    expect([...husler.gradeMapping.keys()]).toEqual([
      "0-",
      "0",
      "0+",
      "0+/1",
      "1-",
      "1",
      "1+",
      "1+/2",
      "2-",
      "2",
      "2+",
      "2+/3",
      "3-",
      "3",
      "3+",
      "3+/4",
      "4-",
      "4",
      "4+",
      "4+/5",
      "5-",
      "5",
      "5+",
      "5+/6",
      "6-",
      "6",
    ]);
    expect(convertGrade("3+", husler, schall)).toBe("AD/D");
    expect(convertGrade("3-", husler, schall)).toBe("PD/AD");
    expect(convertGrade("2+/3", husler, sac)).toBe("T3");
  });

  it("accepts the common alternate spellings and normalizes them to the OSM form (issue #397)", () => {
    // "KX" instead of the bare number, "2-3" instead of "2/3", "K3+/K4" instead of "3+/4"
    expect(husler.normalize("K2")).toBe("2");
    expect(husler.normalize("2-3")).toBe("2+/3");
    expect(husler.normalize("K3+/K4")).toBe("3+/4");
    expect(husler.normalize("K1/K2")).toBe("1+/2");
    // The extremes clamp to the pure grades
    expect(husler.normalize("1-")).toBe("1-");
    expect(husler.normalize("6+")).toBe("6");
  });

  it("accepts the full French names in the Schall scale", () => {
    expect(schall.normalize("Très difficile")).toBe("TD");
    expect(schall.normalize("extrêmement difficile")).toBe("ED");
  });

  it("supports the SAC hiking scale from OSM", () => {
    expect(sac.normalize("mountain_hiking")).toBe("T2");
    expect(sac.normalize("difficult_alpine_hiking")).toBe("T6");
    expect(convertGrade("T3", sac, husler)).toBe("3");
    expect(convertGrade("T5", sac, schall)).toBe("TD");
  });
});

describe("Alpinism: French alpinism <-> Hüsler", () => {
  it.each([
    ["F", "1"],
    ["F/PD", "1+/2"],
    ["PD", "2"],
    ["PD/AD", "2+/3"],
    ["AD", "3"],
    ["AD/D", "3+/4"],
    ["D", "4"],
    ["D/TD", "4+/5"],
    ["TD", "5"],
    ["TD/ED", "5+/6"],
    ["ED", "6"],
  ])("French alpinism %s <-> Hüsler %s", (alpinismGrade, huslerGrade) => {
    expect(convertGrade(alpinismGrade, frenchAlpinism, husler)).toBe(huslerGrade);
    expect(convertGrade(huslerGrade, husler, frenchAlpinism)).toBe(alpinismGrade);
  });

  it("ranks ABO above ED", () => {
    expect(convertGrade("ABO", frenchAlpinism, schall)).toBe("ED");
    expect(convertGrade("ED", schall, frenchAlpinism)).toBe("ED");
  });

  it("accepts the + transition forms and the full French names", () => {
    expect(frenchAlpinism.normalize("PD+")).toBe("PD/AD");
    expect(frenchAlpinism.normalize("Assez difficile")).toBe("AD");
    expect(frenchAlpinism.normalize("abominable")).toBe("ABO");
  });
});

describe("Grade mapping uniqueness rule", () => {
  it("ensures no non-equivalent grades share the same rank in any scale", () => {
    for (const scale of allScales) {
      const rankToGrades = new Map<number, string[]>();
      for (const [grade, rank] of scale.gradeMapping) {
        if (!rankToGrades.has(rank)) rankToGrades.set(rank, []);
        rankToGrades.get(rank)!.push(grade);
      }
      for (const [, grades] of rankToGrades) {
        if (grades.length > 1) {
          // If grades share a rank, they MUST be equivalent notations in YDS
          expect(scale.id).toBe("YDS");
          const isYdsEquivalentPair = grades.every((g) => /5\.\d+[-+]?$/.test(g) || /5\.\d+[a-d](\/[a-d])?$/.test(g));
          expect(isYdsEquivalentPair).toBe(true);
        }
      }
    }
  });

  describe("parseGrade / parseGradeWithDanger", () => {
    it("parses UK trad grades with adjectival danger and technical difficulty", () => {
      expect(parseGrade("E1 5b")).toEqual({
        primary: { grade: "5b", scale: "UKTech" },
        danger: { grade: "E1", scale: "UKAdj" },
        raw: "E1 5b",
      });

      expect(parseGrade("5b E1")).toEqual({
        primary: { grade: "5b", scale: "UKTech" },
        danger: { grade: "E1", scale: "UKAdj" },
        raw: "5b E1",
      });

      expect(parseGrade("HVS 5a")).toEqual({
        primary: { grade: "5a", scale: "UKTech" },
        danger: { grade: "HVS", scale: "UKAdj" },
        raw: "HVS 5a",
      });

      expect(parseGrade("VS 4c")).toEqual({
        primary: { grade: "4c", scale: "UKTech" },
        danger: { grade: "VS", scale: "UKAdj" },
        raw: "VS 4c",
      });

      expect(parseGrade("E3 6a")).toEqual({
        primary: { grade: "6a", scale: "UKTech" },
        danger: { grade: "E3", scale: "UKAdj" },
        raw: "E3 6a",
      });

      expect(parseGrade("E1/5b")).toEqual({
        primary: { grade: "5b", scale: "UKTech" },
        danger: { grade: "E1", scale: "UKAdj" },
        raw: "E1/5b",
      });
    });

    it("parses YDS grades with protection/danger ratings", () => {
      expect(parseGrade("5.10a R")).toEqual({
        primary: { grade: "5.10a", scale: "YDS" },
        danger: { grade: "R", scale: "YDSDanger" },
        raw: "5.10a R",
      });

      expect(parseGrade("5.11b PG-13")).toEqual({
        primary: { grade: "5.11b", scale: "YDS" },
        danger: { grade: "PG-13", scale: "YDSDanger" },
        raw: "5.11b PG-13",
      });

      expect(parseGrade("5.11b PG13")).toEqual({
        primary: { grade: "5.11b", scale: "YDS" },
        danger: { grade: "PG-13", scale: "YDSDanger" },
        raw: "5.11b PG13",
      });

      expect(parseGrade("5.12c X")).toEqual({
        primary: { grade: "5.12c", scale: "YDS" },
        danger: { grade: "X", scale: "YDSDanger" },
        raw: "5.12c X",
      });

      expect(parseGrade("5.10d R/X")).toEqual({
        primary: { grade: "5.10d", scale: "YDS" },
        danger: { grade: "R/X", scale: "YDSDanger" },
        raw: "5.10d R/X",
      });

      expect(parseGrade("5.10a (PG-13)")).toEqual({
        primary: { grade: "5.10a", scale: "YDS" },
        danger: { grade: "PG-13", scale: "YDSDanger" },
        raw: "5.10a (PG-13)",
      });

      expect(parseGrade("5.10a, R")).toEqual({
        primary: { grade: "5.10a", scale: "YDS" },
        danger: { grade: "R", scale: "YDSDanger" },
        raw: "5.10a, R",
      });

      expect(parseGrade("5.10a/R")).toEqual({
        primary: { grade: "5.10a", scale: "YDS" },
        danger: { grade: "R", scale: "YDSDanger" },
        raw: "5.10a/R",
      });
    });

    it("accepts the + variants of the low YDS classes (issue #556)", () => {
      expect(parseGrade("5.7+")).toEqual({
        primary: { grade: "5.7/5.8", scale: "YDS" },
        raw: "5.7+",
      });

      expect(yds.normalize("5.3+")).toBe("5.3/5.4");
    });

    it("parses bouldering and ice grades with danger ratings", () => {
      expect(parseGrade("V7 X")).toEqual({
        primary: { grade: "V7", scale: "Hueco" },
        danger: { grade: "X", scale: "YDSDanger" },
        raw: "V7 X",
      });

      expect(parseGrade("7A R")).toEqual({
        primary: { grade: "7A", scale: "FB" },
        danger: { grade: "R", scale: "YDSDanger" },
        raw: "7A R",
      });

      expect(parseGrade("WI5 R")).toEqual({
        primary: { grade: "WI5", scale: "WI" },
        danger: { grade: "R", scale: "YDSDanger" },
        raw: "WI5 R",
      });

      expect(parseGrade("M8 X")).toEqual({
        primary: { grade: "M8", scale: "Mixed" },
        danger: { grade: "X", scale: "YDSDanger" },
        raw: "M8 X",
      });
    });

    it("parses standalone danger and standalone primary grades", () => {
      expect(parseGrade("E2")).toEqual({
        danger: { grade: "E2", scale: "UKAdj" },
        raw: "E2",
      });

      expect(parseGrade("PG-13")).toEqual({
        danger: { grade: "PG-13", scale: "YDSDanger" },
        raw: "PG-13",
      });

      expect(parseGrade("6a")).toEqual({
        primary: { grade: "6a", scale: "French" },
        raw: "6a",
      });

      expect(parseGrade("5.10a")).toEqual({
        primary: { grade: "5.10a", scale: "YDS" },
        raw: "5.10a",
      });
    });

    it("supports scaleHint parameter", () => {
      expect(parseGrade("6a", "French")?.primary?.scale).toBe("French");
      expect(parseGrade("5b", "UKTech")?.primary?.scale).toBe("UKTech");
      expect(parseGrade("5b", "French")?.primary?.scale).toBe("French");
    });

    it("returns undefined for invalid strings", () => {
      expect(parseGrade("")).toBeUndefined();
      expect(parseGrade("not a grade")).toBeUndefined();
    });
  });
});
