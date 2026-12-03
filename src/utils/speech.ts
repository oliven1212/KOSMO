// Read a text aloud with a Danish voice. Used by TtsButton and by modals that read aloud on their own
export function speak(text: string): void {
    // Stop earlier speech, so many clicks don't queue up
    speechSynthesis.cancel();

    // Create the "thing to say" from the text
    const utterance = new SpeechSynthesisUtterance(text);

    // Use a Danish voice
    utterance.lang = 'da-DK';
    // Speak a bit slower than normal (1 is normal speed)
    utterance.rate = 0.9;
    // Start speaking
    speechSynthesis.speak(utterance);
}

// Stop any speech, e.g. when the button or modal disappears
export function stopSpeaking(): void {
    speechSynthesis.cancel();
}
