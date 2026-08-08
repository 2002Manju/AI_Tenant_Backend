import express from 'express';
import { query } from '../db.js';
import { evaluateDurationGate } from '../agents/a2/gate.js';
import { transcribeCallAudio } from '../agents/a2/transcribe.js';
import { scoreCallCompliance } from '../agents/a2/scoring.js';

const router = express.Router();

/**
 * POST /api/v1/agents/a2/process
 * Telephony Webhook / Recording Processing Endpoint
 */
router.post('/process', async (req, res) => {
  try {
    const {
      tenantId = 'apex-financial',
      callId = `call_${Date.now()}`,
      operatorId = 'op_rohan',
      callDurationSeconds = 42,
      audioUrl = 'https://telephony-storage.com/recordings/call_9981.mp3',
      rawTranscript = null
    } = req.body || {};

    // 1. Evaluate Duration Gate (Efficiency Check)
    const gateResult = evaluateDurationGate(callDurationSeconds, 15);
    if (gateResult.skipped) {
      return res.json({
        success: true,
        callId,
        status: 'skipped',
        durationGate: gateResult,
        message: gateResult.reason
      });
    }

    // 2. Transcribe Audio (or use provided transcript)
    let transcriptData;
    if (rawTranscript) {
      transcriptData = {
        transcriptText: rawTranscript,
        utterances: [{ speaker: 'Speaker 0 (Operator)', text: rawTranscript }]
      };
    } else {
      transcriptData = await transcribeCallAudio(audioUrl, { durationSeconds: callDurationSeconds });
    }

    // 3. Deterministic Compliance Scoring Engine with Speaker Diarization
    const scoreResult = scoreCallCompliance(transcriptData.transcriptText, {
      utterances: transcriptData.utterances
    });

    // 4. Log Call Processing Result to Database (if DB connected)
    try {
      await query(
        `INSERT INTO audit_logs (tenant_id, actor_role, action, resource_type, details)
         VALUES ($1, 'agent_a2', 'CALL_SCORD', 'telephony_recording', $2)`,
        [
          tenantId,
          JSON.stringify({
            callId,
            operatorId,
            duration: callDurationSeconds,
            complianceScore: scoreResult.complianceScore,
            status: scoreResult.status,
            requiresReview: scoreResult.requiresReview,
            violationsCount: scoreResult.detectedViolations.length
          })
        ]
      );
    } catch (dbErr) {
      console.warn('Audit log write warning:', dbErr.message);
    }

    res.json({
      success: true,
      callId,
      tenantId,
      operatorId,
      durationGate: gateResult,
      transcription: transcriptData,
      complianceScoreCard: scoreResult
    });

  } catch (error) {
    console.error('Error processing Agent A2 call intel:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/v1/agents/a2/calls
 * List Processed Calls with Compliance Scores
 */
router.get('/calls', async (req, res) => {
  res.json({
    success: true,
    processedCalls: [
      {
        callId: 'call_9981',
        tenantId: 'apex-financial',
        operatorId: 'Rohan Sharma',
        customerPhone: '+91 98765 43210',
        durationSeconds: 42,
        complianceScore: 85,
        status: 'passed',
        evaluatedAt: new Date(Date.now() - 3600000).toISOString()
      },
      {
        callId: 'call_9982',
        tenantId: 'apex-financial',
        operatorId: 'Amit Verma',
        customerPhone: '+91 98123 45678',
        durationSeconds: 120,
        complianceScore: 40,
        status: 'flagged',
        violations: ['Promised 100% guaranteed return'],
        evaluatedAt: new Date(Date.now() - 7200000).toISOString()
      }
    ]
  });
});

export default router;
