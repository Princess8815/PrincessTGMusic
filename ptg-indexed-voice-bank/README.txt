PTG Voice Engine — indexed commander recording
Extract into repository root, merging existing audio and script folders.
One MP3, one JSON index, one reusable ES module.
Example in a module script:
import { PTGVoice } from '../script/ptg-voice.js';
button.addEventListener('click', () => PTGVoice.speak('Firing at C14').catch(console.error));
Use PTGVoice.stop() on retreat or scene changes.
Index boundaries inferred from silence and supplied recording script; audition before production use.
No existing game files are modified. No API key or runtime generation service needed.
