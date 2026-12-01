'use strict';

const { sanitizeProblem, sanitizeText } = require('./ai.sanitizer');
const {
  buildDomainClassificationPrompt,
  buildDifficultyPredictionPrompt,
  buildComplaintAssistantPrompt,
} = require('./ai.prompts');

const {
  validateDomainOutput,
  validateDifficultyOutput,
  validateComplaintDraft,
} = require('./ai.validation');

const { callClaude } = require('./ai.provider');
const { ValidationError } = require('../../lib/errors');

/**
 * Classify a civic problem into a domain.
 */
async function classifyProblemDomain({
  problem,
  title,
  description,
  allowedDomains,
  providerFn = callClaude,
}) {
  const sanitizedProblem = sanitizeProblem(
    problem || { title, description }
  );

  const prompt = buildDomainClassificationPrompt(
    sanitizedProblem,
    allowedDomains
  );

  const raw = await providerFn(prompt);

  return validateDomainOutput(raw, allowedDomains);
}

/**
 * Predict the difficulty of resolving a civic problem.
 */
async function predictProblemDifficulty({
  problem,
  title,
  description,
  providerFn = callClaude,
}) {
  const sanitizedProblem = sanitizeProblem(
    problem || { title, description }
  );

  const prompt = buildDifficultyPredictionPrompt(sanitizedProblem);

  const raw = await providerFn(prompt);

  return validateDifficultyOutput(raw);
}

/**
 * Generate a citizen-friendly complaint draft from Hinglish,
 * Hindi, Roman Hindi or English input.
 */
async function generateComplaintDraft({
  complaint,
  allowedDomains,
  providerFn = callClaude,
}) {
  const sanitizedComplaint = sanitizeText(complaint, 3000);

  if (!sanitizedComplaint || sanitizedComplaint.length < 20) {
    throw new ValidationError(
      'Complaint must contain at least 20 characters'
    );
  }

  if (!Array.isArray(allowedDomains) || allowedDomains.length === 0) {
    throw new ValidationError(
      'Complaint categories are unavailable'
    );
  }

  const prompt = buildComplaintAssistantPrompt(
    sanitizedComplaint,
    allowedDomains
  );

  const raw = await providerFn(prompt);

  return validateComplaintDraft(raw, allowedDomains);
}

module.exports = {
  classifyProblemDomain,
  predictProblemDifficulty,
  generateComplaintDraft,
};