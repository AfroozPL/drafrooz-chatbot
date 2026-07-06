import type OpenAI from "openai";
import type { Channel } from "@/lib/brain/identity";
import { captureLead, type CaptureLeadInput } from "@/lib/brain/tools/captureLead";
import {
  checkRegistrationStatus,
  type CheckRegistrationStatusInput,
} from "@/lib/brain/tools/checkRegistrationStatus";

/**
 * Exactly two function-calling tools, per spec: lead generation and
 * registration status lookup. Long-term memory is handled automatically
 * elsewhere (lib/brain/memory/extractFacts.ts) and is intentionally not a
 * third tool here.
 *
 * OpenRouter uses the OpenAI tool format: {type:"function", function:{...}}
 * rather than Anthropic's {name, description, input_schema} format.
 */
export const TOOLS: OpenAI.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "capture_lead",
      description:
        "Save a potential lead's contact details and notes when the user expresses interest in enrolling, requests a callback, or explicitly provides their name/email/phone. Only call when the user has actually provided at least a name or email — do not call speculatively.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "The lead's full name." },
          email: { type: "string", description: "The lead's email address." },
          phone: { type: "string", description: "The lead's phone number." },
          notes: { type: "string", description: "Anything relevant about their interest." },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_registration_status",
      description:
        "Look up a user's registration/enrollment status. Call when the user asks about their application status and provides either an email or a reference code.",
      parameters: {
        type: "object",
        properties: {
          email: { type: "string", description: "The email used to register." },
          reference_code: { type: "string", description: "The registration reference code." },
        },
        required: [],
      },
    },
  },
];

export async function dispatchTool(
  name: string,
  input: Record<string, unknown>,
  userKey: string,
  channel: Channel
): Promise<string> {
  switch (name) {
    case "capture_lead":
      return captureLead(input as CaptureLeadInput, userKey, channel);
    case "check_registration_status":
      return checkRegistrationStatus(input as CheckRegistrationStatusInput);
    default:
      return `Unknown tool: ${name}`;
  }
}
