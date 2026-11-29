export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

function viVoice() {
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('vi'))
}

export function speak(text: string, onEnd?: () => void) {
  if (!canSpeak) { onEnd?.(); return }
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'vi-VN'
  u.rate = 0.9
  const v = viVoice()
  if (v) u.voice = v
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (canSpeak) speechSynthesis.cancel()
}
