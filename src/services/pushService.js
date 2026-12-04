export async function triggerBackgroundPush({
  recipientId,
  recipientIds,
  title,
  message,
  link = '/notifications',
  tag = 'sketchstartup-alert',
  isTest = false,
}) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;

    const idToken = await currentUser.getIdToken();
    const res = await fetch('/.netlify/functions/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        recipientId,
        recipientIds,
        title,
        message,
        link,
        tag,
        isTest,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, sent: 0, error: data.error || `Server error (${res.status})` };
    }
    return data;
  } catch (err) {
    return { ok: false, sent: 0, error: err?.message || 'Push endpoint unreachable.' };
  }
}