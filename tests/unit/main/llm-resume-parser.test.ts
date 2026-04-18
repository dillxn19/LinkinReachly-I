import { describe, expect, it, vi, beforeEach } from 'vitest'
import { parseResumeWithLlm } from '../../../src/main/llm-resume-parser'
import * as llmCore from '../../../src/main/llm-core'

// Mock the logger so our tests don't spam the console
vi.mock('../../../src/main/app-log', () => ({
  appLog: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }
}))

describe('llm-resume-parser - Schema Adherence Recovery', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('gracefully handles LLM schema hallucinations (stringified numbers and arrays)', async () => {
    // 1. Setup: Mock the LLM returning slightly malformed JSON types
    const malformedLlmOutput = {
      name: "Jane Doe",
      languages: "English, Spanish", // LLM returned a string instead of an array
      education: [
        {
          institution: "State University",
          graduationYear: "2020", // LLM returned a string instead of a number
          highlights: "Dean's list, Honors" // String instead of array
        }
      ],
      entries: []
    };

    // Intercept the low-level LLM call to return our malformed JSON
    vi.spyOn(llmCore, 'callLlmDirect').mockResolvedValue(JSON.stringify(malformedLlmOutput));

    // 2. Action: Run the parser
    const profile = await parseResumeWithLlm("dummy resume text");

    // 3. Assertion: The defensive parsing should have caught and fixed the types
    expect(profile.languages).toEqual(['English', 'Spanish']);
    expect(profile.education[0].graduationYear).toBe(2020);
    expect(profile.education[0].highlights).toEqual(["Dean's list", "Honors"]);
  })
})