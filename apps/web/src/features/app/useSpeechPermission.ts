import { useCallback, useMemo, useState } from "react";

export function speechPermissionKey(owner: string): string {
  return `tilchi_kids_speech:${owner}`;
}

export function useSpeechPermission(owner: string) {
  const voiceKey = speechPermissionKey(owner);
  const [speechSetting, setSpeechSetting] = useState<{ key: string; allowed: boolean }>();

  const speechAllowed = useMemo(() => {
    if (speechSetting?.key === voiceKey) return speechSetting.allowed;
    try {
      return localStorage.getItem(voiceKey) === "yes";
    } catch {
      return false;
    }
  }, [speechSetting, voiceKey]);

  const changeSpeech = useCallback(
    (allowed: boolean) => {
      setSpeechSetting({ key: voiceKey, allowed });
      try {
        if (allowed) localStorage.setItem(voiceKey, "yes");
        else localStorage.removeItem(voiceKey);
      } catch {
        /* Keep the choice only for this session. */
      }
    },
    [voiceKey],
  );

  return { speechAllowed, changeSpeech };
}
