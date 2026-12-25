// The one switch for paid voice calls. While it is off, the call button and
// the microphone both use the browser's own speech, even with the call
// service's keys set. Set it to true to bring the calls back.
export const PAID_VOICE: boolean = false;

export type VoiceProviderName = "vapi" | "web-speech";

export function voiceProvider(env: Record<string, string | undefined>, paid = PAID_VOICE): VoiceProviderName {
  return paid && env.NEXT_PUBLIC_VAPI_PUBLIC_KEY && env.VAPI_PRIVATE_KEY ? "vapi" : "web-speech";
}
