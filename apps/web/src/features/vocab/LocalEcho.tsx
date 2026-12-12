import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { IconMic } from "../../icons";
import { stopSpeech } from "../../sound";

type Recording = { recorder: MediaRecorder; timer: ReturnType<typeof setTimeout> };

export type EchoControl = { cancel: () => void };

export function LocalEcho({ t, onStart, ref, muted }: {
  ref?: Ref<EchoControl>;
  muted?: boolean;
  t: (text: string) => string;
  onStart?: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<string>();
  const [error, setError] = useState(false);
  const active = useRef<Recording | null>(null);
  const revision = useRef(0);
  const replay = useRef<HTMLAudioElement>(null);

  useImperativeHandle(ref, () => ({
    cancel() {
      revision.current++;
      stop();
      replay.current?.pause();
      setRecording(false);
      setPending(false);
    },
  }));

  function stop() {
    const session = active.current;
    if (!session) return;
    active.current = null;
    clearTimeout(session.timer);
    if (session.recorder.state !== "inactive") session.recorder.stop();
    session.recorder.stream.getTracks().forEach((track) => track.stop());
  }

  useEffect(() => () => {
    revision.current++;
    stop();
  }, []);
  useEffect(() => () => {
    if (clip) URL.revokeObjectURL(clip);
  }, [clip]);

  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return <p>{t("Soʻzni eshit va ovoz chiqarib qaytar.")}</p>;
  }

  async function start() {
    onStart?.();
    const run = ++revision.current;
    setError(false);
    setPending(true);
    setClip(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (run !== revision.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      try {
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };
        recorder.onerror = () => {
          if (run !== revision.current) return;
          stop();
          setRecording(false);
          setError(true);
        };
        recorder.onstop = () => {
          if (run !== revision.current) return;
          stop();
          setRecording(false);
          if (!chunks.length) setError(true);
          else setClip(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })));
        };
        stopSpeech();
        recorder.start();
        active.current = { recorder, timer: setTimeout(stop, 6000) };
        setRecording(true);
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        setError(true);
      }
    } catch {
      if (run === revision.current) setError(true);
    } finally {
      if (run === revision.current) setPending(false);
    }
  }

  return (
    <div className="echo-practice">
      <button type="button" className="btn btn-surface" onClick={() => {
        if (pending) {
          revision.current++;
          setPending(false);
        } else if (recording) {
          stop();
        } else {
          void start();
        }
      }}>
        <IconMic size={20} />
        {t(pending ? "Bekor qilish" : recording ? "Yozishni tugatish" : "Ayt va ovozingni eshit")}
      </button>
      {pending && <small role="status">{t("Mikrofon uchun ruxsat kutilmoqda.")}</small>}
      {clip && !muted && (
        <audio
          ref={replay}
          controls
          onPlay={() => { onStart?.(); stopSpeech(); }}
          src={clip}
          aria-label={t("Yozilgan ovoz")}
        />
      )}
      {error && <p role="status">{t("Mikrofon ochilmadi. Soʻzni eshit va ovoz chiqarib qaytar.")}</p>}
    </div>
  );
}
