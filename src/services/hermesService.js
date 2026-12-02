const BACKEND_BASE = "";
const requestTimeout = () => ({ signal: AbortSignal.timeout(12000) });

async function hermesRequest(path, body) {
  let response;
  try {
    response = await fetch(`/api/hermes/${path}`, {
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(135000),
    });
  } catch {
    throw new Error('Hermes could not reach the campus server. Please retry.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.success === false) {
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'The Hermes service is unavailable. Please retry.');
  }
  return data;
}

export const getHermesStatus = () => hermesRequest('status');
export const queryHermesAgent = (message, userContext = {}) => hermesRequest('chat', { message, user_context: userContext });
export const dispatchWithHermesAgent = ticket => hermesRequest('dispatch', {
  ticket_id: ticket.id, title: ticket.title, category: ticket.category, location: ticket.location,
  severity: ticket.severity, detected_by: ticket.detectedBy || 'Guardian Campus Sentinel',
});

export async function transcribeVoiceAudio(audioBlob) {
  try {
    const formData = new FormData();
    formData.append("file", audioBlob, "recording.webm");
    const res = await fetch(`${BACKEND_BASE}/api/voice/transcribe`, {
      method: "POST",
      body: formData,
      ...requestTimeout(),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.text) {
        return { success: true, text: data.text.trim() };
      }
      return { success: true, text: "", isEmpty: true, error: data.error };
    } else {
      const errText = await res.text();
      return { success: false, text: "", error: `Server HTTP ${res.status}: ${errText}` };
    }
  } catch (err) {
    console.warn("Audio upload transcription error:", err);
    return { 
      success: false, 
      text: "", 
      error: `Voice server disconnected. Ensure backend server is running at ${BACKEND_BASE}` 
    };
  }
}


