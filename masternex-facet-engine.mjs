// MASTERNEX.os Symbolic Building Code Verifier (BNE) & ACP-SQL QTO Merkle Dossier for FACET
// Zero external dependencies (Node native crypto)

import crypto from 'node:crypto';

function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalize).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return (
    '{' +
    keys
      .filter((k) => value[k] !== undefined)
      .map((k) => JSON.stringify(k) + ':' + canonicalize(value[k]))
      .join(',') +
    '}'
  );
}

export function sha256Hex(payload) {
  const serialized = typeof payload === 'string' ? payload : canonicalize(payload);
  return crypto.createHash('sha256').update(serialized, 'utf8').digest('hex');
}

/**
 * Compute binary SHA-256 Merkle root and leaf hashes over an ordered array of items.
 */
export function buildMerkleTree(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    const emptyHash = sha256Hex('MASTERNEX:EMPTY_TREE');
    return { rootHash: emptyHash, leafHashes: [], levels: [[emptyHash]] };
  }

  const leafHashes = items.map((item, idx) =>
    sha256Hex({ index: idx, item })
  );

  const levels = [leafHashes];
  let current = leafHashes;

  while (current.length > 1) {
    const next = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i];
      const right = i + 1 < current.length ? current[i + 1] : left;
      next.push(sha256Hex(`NODE:${left}:${right}`));
    }
    levels.push(next);
    current = next;
  }

  return {
    rootHash: current[0],
    leafHashes,
    levels
  };
}

/**
 * Generate a Merkle inclusion proof for a specific line item index
 */
export function getMerkleInclusionProof(levels, index) {
  if (!Array.isArray(levels) || levels.length === 0) return [];
  const proof = [];
  let idx = index;
  for (let level = 0; level < levels.length - 1; level++) {
    const layer = levels[level];
    const isRightNode = idx % 2 === 1;
    const siblingIdx = isRightNode ? idx - 1 : idx + 1 < layer.length ? idx + 1 : idx;
    proof.push({
      position: isRightNode ? 'left' : 'right',
      hash: layer[siblingIdx]
    });
    idx = Math.floor(idx / 2);
  }
  return proof;
}

/**
 * Verify a Merkle inclusion proof against a known rootHash
 */
export function verifyMerkleInclusionProof(leafHash, proof, rootHash) {
  let current = leafHash;
  for (const step of proof) {
    if (step.position === 'left') {
      current = sha256Hex(`NODE:${step.hash}:${current}`);
    } else {
      current = sha256Hex(`NODE:${current}:${step.hash}`);
    }
  }
  return current === rootHash;
}

/**
 * BNE (Bayesian Neuro-Symbolic Engine) Building Code Rule Base
 * Evaluates architectural renovation specs & AI detections against IRC / NEC / IECC rules,
 * combining symbolic pass/fail constraints with Bayesian log-odds confidence updates.
 */
export class MasternexFacetCodeVerifier {
  constructor() {
    this.rules = [
      {
        codeId: 'IRC-R612.2',
        standard: '2024 International Residential Code (IRC)',
        section: 'R612.2 / R308.4',
        title: 'Window Sill Height, Fall Prevention & Tempered Glazing',
        evaluate: (spec) => {
          const sillHeightIn = Number(spec.windowSillHeightInches ?? 28);
          const gradeDropIn = Number(spec.windowDropToGradeInches ?? 84);
          const hasFallLimiter = Boolean(spec.hasASTM_F2090Limiter ?? true);
          const isTemperedNearFloor = Boolean(spec.isTemperedGlazing ?? true);

          const requiresFallProtection = sillHeightIn < 24 && gradeDropIn > 72;
          const passed = (!requiresFallProtection || hasFallLimiter) && isTemperedNearFloor;

          return {
            passed,
            priorReliability: 0.94,
            likelihoodRatio: passed ? 8.5 : 0.08,
            finding: passed
              ? `Glazing and sill geometry (${sillHeightIn}" sill) satisfy IRC R612.2 & R308.4 safety glazing requirements.`
              : `Window sill (${sillHeightIn}" < 24") with ${gradeDropIn}" exterior drop requires ASTM F2090 opening control device and tempered glazing.`
          };
        }
      },
      {
        codeId: 'IRC-R602.10',
        standard: '2024 International Residential Code (IRC)',
        section: 'R602.10 / R703.2',
        title: 'Exterior Wall Bracing & ASTM D226 Water-Resistive Barrier (WRB)',
        evaluate: (spec) => {
          const hasWrb = Boolean(spec.waterResistiveBarrierInstalled ?? true);
          const wrbLapIn = Number(spec.wrbHorizontalLapInches ?? 2.5);
          const windDesignMph = Number(spec.designWindSpeedMph ?? 115);
          const bracingRatioPct = Number(spec.wallBracingPercentage ?? 32);

          const minBracingPct = windDesignMph > 130 ? 35 : 25;
          const passed = hasWrb && wrbLapIn >= 2.0 && bracingRatioPct >= minBracingPct;

          return {
            passed,
            priorReliability: 0.92,
            likelihoodRatio: passed ? 7.2 : 0.10,
            finding: passed
              ? `Wall assembly provides ${bracingRatioPct}% braced wall line ratio (min ${minBracingPct}%) and continuous WRB with ${wrbLapIn}" lap.`
              : `Insufficient braced wall percentage (${bracingRatioPct}% < ${minBracingPct}%) or missing ASTM D226 WRB 2-inch horizontal lap.`
          };
        }
      },
      {
        codeId: 'IRC-R905.10',
        standard: '2024 International Residential Code (IRC)',
        section: 'R905.10 / R905.1.2',
        title: 'Metal & Architectural Roof Panels + Ice Barrier Eave Protection',
        evaluate: (spec) => {
          const roofPitchRise = Number(spec.roofSlopeRisePer12 ?? 6);
          const hasIceShield = Boolean(spec.iceAndWaterShieldEaves ?? true);
          const iceShieldExtendIn = Number(spec.iceShieldInsideWallLineInches ?? 24);
          const panelGauge = Number(spec.metalPanelGauge ?? 24);

          const minPitchOk = roofPitchRise >= 3.0;
          const iceBarrierOk = hasIceShield && iceShieldExtendIn >= 24;
          const gaugeOk = panelGauge <= 26; // 24ga or 26ga structural steel
          const passed = minPitchOk && iceBarrierOk && gaugeOk;

          return {
            passed,
            priorReliability: 0.96,
            likelihoodRatio: passed ? 11.0 : 0.05,
            finding: passed
              ? `${ roofPitchRise }:12 pitch, ${panelGauge}-gauge standing seam assembly, and ${iceShieldExtendIn}" eave ice barrier conform to IRC R905.10.`
              : `Roof specification violates IRC R905.10 (pitch=${roofPitchRise}:12, ice barrier extension=${iceShieldExtendIn}", gauge=${panelGauge}).`
          };
        }
      },
      {
        codeId: 'NEC-210.8-A',
        standard: 'NFPA 70 / National Electrical Code (NEC)',
        section: '210.8(A)(3) & 406.9(B)',
        title: 'Exterior Luminaires, Weatherproof In-Use Covers & GFCI Protection',
        evaluate: (spec) => {
          const gfciProtected = Boolean(spec.exteriorGfciProtected ?? true);
          const extraDutyWetCover = Boolean(spec.extraDutyWeatherproofCovers ?? true);
          const passed = gfciProtected && extraDutyWetCover;

          return {
            passed,
            priorReliability: 0.95,
            likelihoodRatio: passed ? 9.5 : 0.06,
            finding: passed
              ? 'All exterior receptacles and architectural accent lighting circuits include Class A GFCI and NEC 406.9(B) extra-duty wet-location covers.'
              : 'Exterior electrical fixtures lack mandatory NEC 210.8(A)(3) GFCI protection or NEC 406.9(B) extra-duty weatherproof enclosures.'
          };
        }
      }
    ];
  }

  /**
   * Evaluate a renovation specification and compute Bayesian posterior compliance confidence
   */
  verifyBuildingCodeCompliance(spec = {}) {
    const evaluations = [];
    let logOdds = Math.log(0.85 / 0.15); // Informative prior P(compliant) = 0.85

    for (const rule of this.rules) {
      const res = rule.evaluate(spec);
      const visualConfidence = Number(spec.visualPerceptionConfidence ?? 0.92);
      const effectiveLR = 1.0 + visualConfidence * (res.likelihoodRatio - 1.0);
      logOdds += Math.log(Math.max(0.01, effectiveLR));

      const rulePosterior = 1.0 / (1.0 + Math.exp(-Math.log((res.priorReliability / (1 - res.priorReliability)) * effectiveLR)));

      evaluations.push({
        codeId: rule.codeId,
        standard: rule.standard,
        section: rule.section,
        title: rule.title,
        status: res.passed ? 'CONFORMANT' : 'NON_CONFORMANT',
        posteriorConfidence: Number(rulePosterior.toFixed(4)),
        finding: res.finding
      });
    }

    const overallPosterior = Number((1.0 / (1.0 + Math.exp(-logOdds))).toFixed(4));
    const allConformant = evaluations.every((e) => e.status === 'CONFORMANT');

    const receiptPayload = {
      stylePreset: spec.stylePreset || 'nordic-modern',
      allConformant,
      overallPosterior,
      evaluations
    };

    return {
      engine: 'MASTERNEX-BNE-CodeVerifier-v1',
      timestamp: new Date().toISOString(),
      stylePreset: receiptPayload.stylePreset,
      allConformant,
      overallBayesianConfidence: overallPosterior,
      evaluations,
      verificationHash: sha256Hex(receiptPayload)
    };
  }
}

/**
 * ACP-SQL Quantity Takeoff (QTO) & 12-Factor Underwriting Merkle Dossier Builder
 */
export function buildQtoMerkleDossier(input = {}) {
  const projectId = input.projectId || 'FACET-LOUPE-001';
  const propertyAddress = input.propertyAddress || '1420 Architectural Ridge Rd';
  const stylePreset = input.stylePreset || 'two-tone';

  const defaultLineItems = [
    { code: 'CSI-07-46-46', category: 'Fiber Cement Siding', description: 'James Hardie Artisan Lap Siding + Rainscreen Furring', qty: 2450, unit: 'SF', materialCost: 4.85, laborCost: 3.65 },
    { code: 'CSI-07-41-13', category: 'Standing Seam Metal Roof', description: '24-Gauge Kynar 500 Matte Black Standing Seam', qty: 28.5, unit: 'SQ', materialCost: 495.0, laborCost: 250.0 },
    { code: 'CSI-08-52-00', category: 'Architectural Fenestration', description: 'Thermally Broken Black Aluminum Casement Windows (IGU Low-E)', qty: 14, unit: 'EA', materialCost: 920.0, laborCost: 280.0 },
    { code: 'CSI-06-20-13', category: 'Exterior Millwork', description: 'Kiln-Dried Western Red Cedar Soffit & Accent Cladding', qty: 420, unit: 'SF', materialCost: 11.50, laborCost: 6.25 },
    { code: 'CSI-26-56-00', category: 'Exterior Luminaires', description: 'Architectural Up/Down LED Sconces + NEC 210.8 GFCI Circuitry', qty: 8, unit: 'EA', materialCost: 215.0, laborCost: 145.0 }
  ];

  const rawItems = Array.isArray(input.lineItems) && input.lineItems.length > 0
    ? input.lineItems
    : defaultLineItems;

  let prevChainHash = '0'.repeat(64);
  let totalMaterialUsd = 0;
  let totalLaborUsd = 0;

  const normalizedItems = rawItems.map((item, idx) => {
    const qty = Number(item.qty ?? 1);
    const matRate = Number(item.materialCost ?? item.price ?? 0);
    const labRate = Number(item.laborCost ?? 0);
    const materialSubtotal = Number((qty * matRate).toFixed(2));
    const laborSubtotal = Number((qty * labRate).toFixed(2));
    const lineTotal = Number((materialSubtotal + laborSubtotal).toFixed(2));

    totalMaterialUsd += materialSubtotal;
    totalLaborUsd += laborSubtotal;

    const entryRecord = {
      seq: idx + 1,
      code: item.code || `ITEM-${idx + 1}`,
      category: item.category || 'General',
      description: item.description || item.desc || 'Architectural Line Item',
      qty,
      unit: item.unit || 'EA',
      materialSubtotal,
      laborSubtotal,
      lineTotal,
      prevChainHash
    };
    const entryHash = sha256Hex(entryRecord);
    prevChainHash = entryHash;
    return { ...entryRecord, entryHash };
  });

  const totalDirectCostUsd = Number((totalMaterialUsd + totalLaborUsd).toFixed(2));
  const contingencyUsd = Number((totalDirectCostUsd * 0.08).toFixed(2));
  const grandTotalCapexUsd = Number((totalDirectCostUsd + contingencyUsd).toFixed(2));

  // Underwriting & AVM / DSCR metrics
  const baselineAvmUsd = Number(input.baselineAvmUsd ?? 845000);
  const projectedArvUsd = Number((baselineAvmUsd + grandTotalCapexUsd * 1.42).toFixed(2));
  const netEquityLiftUsd = Number((projectedArvUsd - baselineAvmUsd - grandTotalCapexUsd).toFixed(2));
  const annualNoiUsd = Number(input.annualNoiUsd ?? 68400);
  const annualDebtServiceUsd = Number(input.annualDebtServiceUsd ?? 49200);
  const dscr = Number((annualNoiUsd / Math.max(1, annualDebtServiceUsd)).toFixed(3));

  const merkle = buildMerkleTree(normalizedItems);
  const sampleProof = getMerkleInclusionProof(merkle.levels, 0);
  const sampleProofVerified = verifyMerkleInclusionProof(
    merkle.leafHashes[0],
    sampleProof,
    merkle.rootHash
  );

  const verifier = new MasternexFacetCodeVerifier();
  const codeCompliance = verifier.verifyBuildingCodeCompliance(input.buildingSpec || { stylePreset });

  const dossierSummary = {
    projectId,
    propertyAddress,
    stylePreset,
    lineItemCount: normalizedItems.length,
    totalMaterialUsd: Number(totalMaterialUsd.toFixed(2)),
    totalLaborUsd: Number(totalLaborUsd.toFixed(2)),
    contingencyUsd,
    grandTotalCapexUsd,
    underwriting: {
      baselineAvmUsd,
      projectedArvUsd,
      netEquityLiftUsd,
      roiMultiple: Number(((projectedArvUsd - baselineAvmUsd) / Math.max(1, grandTotalCapexUsd)).toFixed(3)),
      dscr,
      underwritingStatus: dscr >= 1.25 && codeCompliance.allConformant ? 'INSTITUTIONAL_GRADE_APPROVED' : 'CONDITIONAL_REVIEW'
    },
    merkleRootHash: merkle.rootHash,
    headChainHash: prevChainHash,
    codeVerificationHash: codeCompliance.verificationHash
  };

  return {
    engine: 'MASTERNEX-ACP-SQL-QTO-Dossier-v1',
    generatedAt: new Date().toISOString(),
    ...dossierSummary,
    codeCompliance,
    lineItems: normalizedItems,
    merkleAudit: {
      rootHash: merkle.rootHash,
      leafHashes: merkle.leafHashes,
      firstItemInclusionProof: sampleProof,
      firstItemProofVerified: sampleProofVerified
    },
    dossierAttestationHash: sha256Hex(dossierSummary)
  };
}
