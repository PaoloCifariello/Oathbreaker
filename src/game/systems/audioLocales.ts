import { registerLocaleSlice, type LocaleSlice } from '@/i18n';

export const AUDIO_PACK_LOCALES = {
  en: {
    'audio.master': 'Master',
    'audio.music': 'Music',
    'audio.sfx': 'SFX',
    'audio.ambience': 'Ambience',
    'audio.muteHint': '[M] Mute',
    'audio.toastMuted': 'Audio Muted [M]',
    'audio.toastUnmuted': 'Audio On [M]',
  },
  it: {
    'audio.master': 'Generale',
    'audio.music': 'Musica',
    'audio.sfx': 'Effetti',
    'audio.ambience': 'Ambiente',
    'audio.muteHint': '[M] Muto',
    'audio.toastMuted': 'Audio Disattivato [M]',
    'audio.toastUnmuted': 'Audio Attivo [M]',
  },
} satisfies LocaleSlice;

registerLocaleSlice('pack-audio-sfx', AUDIO_PACK_LOCALES);
