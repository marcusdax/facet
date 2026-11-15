import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MasternexFacetCodeVerifier,
  buildQtoMerkleDossier,
  buildMerkleTree,
  getMerkleInclusionProof,
  verifyMerkleInclusionProof
} from '../masternex-facet-engine.mjs';

test('MasternexFacetCodeVerifier validates conformant IRC & NEC architectural specifications', () => {
  const verifier = new MasternexFacetCodeVerifier();
  const report = verifier.verifyBuildingCodeCompliance({
    stylePreset: 'nordic',
    windowSillHeightInches: 30,
    windowDropToGradeInches: 80,
    hasASTM_F2090Limiter: true,
    isTemperedGlazing: true,
    waterResistiveBarrierInstalled: true,
    wrbHorizontalLapInches: 3.0,
    designWindSpeedMph: 115,
    wallBracingPercentage: 34,
    roofSlopeRisePer12: 6,
    iceAndWaterShieldEaves: true,
    iceShieldInsideWallLineInches: 28,
    metalPanelGauge: 24,
    exteriorGfciProtected: true,
    extraDutyWeatherproofCovers: true
  });

  assert.equal(report.allConformant, true);
  assert.ok(report.overallBayesianConfidence > 0.99);
  assert.equal(report.evaluations.length, 4);
  assert.equal(report.verificationHash.length, 64);
});

test('MasternexFacetCodeVerifier flags non-conformant low window sill without fall limiter and shallow roof pitch', () => {
  const verifier = new MasternexFacetCodeVerifier();
  const report = verifier.verifyBuildingCodeCompliance({
    windowSillHeightInches: 18,
    windowDropToGradeInches: 96,
    hasASTM_F2090Limiter: false,
    roofSlopeRisePer12: 2.0,
    iceShieldInsideWallLineInches: 12
  });

  assert.equal(report.allConformant, false);
  const windowRule = report.evaluations.find((r) => r.codeId === 'IRC-R612.2');
  const roofRule = report.evaluations.find((r) => r.codeId === 'IRC-R905.10');
  assert.equal(windowRule.status, 'NON_CONFORMANT');
  assert.equal(roofRule.status, 'NON_CONFORMANT');
});

test('buildQtoMerkleDossier generates tamper-evident SHA-256 hash chain, Merkle inclusion proof, and DSCR underwriting metrics', () => {
  const dossier = buildQtoMerkleDossier({
    projectId: 'FACET-TEST-77',
    propertyAddress: '4821 Preston Hollow Dr, Dallas TX',
    stylePreset: 'two-tone',
    baselineAvmUsd: 950000,
    annualNoiUsd: 78000,
    annualDebtServiceUsd: 52000
  });

  assert.equal(dossier.projectId, 'FACET-TEST-77');
  assert.equal(dossier.lineItemCount, 5);
  assert.ok(dossier.grandTotalCapexUsd > 40000);
  assert.equal(dossier.underwriting.dscr, 1.5);
  assert.equal(dossier.underwriting.underwritingStatus, 'INSTITUTIONAL_GRADE_APPROVED');
  assert.equal(dossier.merkleAudit.firstItemProofVerified, true);
  assert.equal(dossier.dossierAttestationHash.length, 64);

  // Verify Merkle proof explicitly on item index 2
  const tree = buildMerkleTree(dossier.lineItems);
  const proof2 = getMerkleInclusionProof(tree.levels, 2);
  assert.equal(verifyMerkleInclusionProof(tree.leafHashes[2], proof2, tree.rootHash), true);
});
