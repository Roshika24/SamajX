'use strict';

const { z } = require('zod');
const { ValidationError } = require('../../lib/errors');

/**
 * Safely parse JSON from raw LLM output, stripping markdown wrappers.
 */
function extractAndParseJSON(raw) {
  if (typeof raw !== 'string') {
    throw new ValidationError('AI response was not text');
  }

  let cleaned = raw.trim();

  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new ValidationError(`AI response is not valid JSON: ${err.message}`);
  }
}

/**
 * Schema for domain classification output.
 */
const domainOutputSchema = z.object({
  domain_slug: z.string().trim().min(2).max(50),
  explanation: z.string().trim().min(5).max(1000),
});

function validateDomainOutput(raw, allowedDomains) {
  const json = extractAndParseJSON(raw);
  const parsed = domainOutputSchema.safeParse(json);

  if (!parsed.success) {
    throw new ValidationError(
      'AI domain classification output failed schema validation',
      parsed.error.issues
    );
  }

  const matched = allowedDomains.find(
    (d) => d.slug.toLowerCase() === parsed.data.domain_slug.toLowerCase()
  );

  if (!matched) {
    throw new ValidationError(`AI returned unknown domain slug: "${parsed.data.domain_slug}"`);
  }

  return {
    domainId: matched.id,
    domainSlug: matched.slug,
    explanation: parsed.data.explanation,
  };
}

/**
 * Schema for difficulty prediction output.
 */
const difficultyOutputSchema = z.object({
  difficulty: z.enum(['small', 'medium', 'hard']),
  explanation: z.string().trim().min(5).max(1000),
});

function validateDifficultyOutput(raw) {
  const json = extractAndParseJSON(raw);
  const parsed = difficultyOutputSchema.safeParse(json);

  if (!parsed.success) {
    throw new ValidationError(
      'AI difficulty prediction output failed schema validation',
      parsed.error.issues
    );
  }

  return {
    difficulty: parsed.data.difficulty,
    explanation: parsed.data.explanation,
  };
}

/**
 * Schema for Smart Complaint Assistant output.
 */
const complaintDraftSchema = z.object({
  title: z.string().trim().min(8).max(500),
  description: z.string().trim().min(20).max(5000),
  category: z.string().trim().min(1).max(50),
  location: z.object({
    state: z.string().trim().max(200),
    district: z.string().trim().max(200),
    city: z.string().trim().max(200),
    locality: z.string().trim().max(200),
    address: z.string().trim().max(1000),
  }),
});

function validateComplaintDraft(raw, allowedDomains) {
  const json = extractAndParseJSON(raw);
  const parsed = complaintDraftSchema.safeParse(json);

  if (!parsed.success) {
    throw new ValidationError(
      'AI complaint draft failed validation',
      parsed.error.issues
    );
  }

  const matchedDomain = allowedDomains.find(
    (d) => d.slug.toLowerCase() === parsed.data.category.toLowerCase()
  );

  if (!matchedDomain) {
    throw new ValidationError('AI returned an unknown complaint category');
  }

  return {
    title: parsed.data.title,
    description: parsed.data.description,
    category: matchedDomain.slug,
    location: parsed.data.location,
  };
}

module.exports = {
  extractAndParseJSON,
  validateDomainOutput,
  validateDifficultyOutput,
  validateComplaintDraft,
};