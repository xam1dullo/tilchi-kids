import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { parseAgeBand, type AgeBand } from "@tilchi-kids/domain";
import type { Learner } from "./profile";
import {
  alignLearning,
  readDeviceLearning,
  rememberLearnerAge,
  writeDeviceLearning,
  type DeviceLearning,
} from "./learningSync";

type PracticeDay = {
  lessons?: number;
  independent?: number;
  assisted?: number;
  missed?: number;
};

type Args = {
  ownerId: string;
  learner?: Learner;
  snapshot?: unknown;
  practiceDays?: readonly PracticeDay[];
  onLearner: (value: Learner) => void;
};

export function useLearningPolicy({ ownerId, learner, snapshot, practiceDays, onLearner }: Args) {
  const onLearnerRef = useRef(onLearner);
  onLearnerRef.current = onLearner;
  const learnerRef = useRef(learner);
  learnerRef.current = learner;
  const [device, setDevice] = useState<DeviceLearning>(readDeviceLearning);

  const aligned = useMemo(
    () => alignLearning({ device, learnerAge: learner?.age, snapshot, practiceDays }),
    [device, learner?.age, snapshot, practiceDays],
  );

  useLayoutEffect(() => {
    document.documentElement.dataset.age = aligned.ageBand;
  }, [aligned.ageBand]);

  useEffect(() => {
    if (!aligned.ageWasChosen && !aligned.shouldPersistStage) return;
    const current = readDeviceLearning();
    const next: DeviceLearning = {
      ageBand: aligned.ageWasChosen ? aligned.ageBand : current.ageBand,
      progressionStage: aligned.shouldPersistStage ? aligned.progressionStage : current.progressionStage,
    };
    if (current.ageBand === next.ageBand && current.progressionStage === next.progressionStage) return;
    writeDeviceLearning(next);
    setDevice(next);
  }, [aligned]);

  useEffect(() => {
    if (!ownerId || !device.ageBand) return;
    if (parseAgeBand(learner?.age) === device.ageBand) return;
    onLearnerRef.current(rememberLearnerAge(ownerId, learnerRef.current, device.ageBand));
  }, [ownerId, device.ageBand, learner?.age]);

  const setAgeBand = useCallback(
    (band: AgeBand) => {
      const next = { ageBand: band, progressionStage: device.progressionStage };
      writeDeviceLearning(next);
      setDevice(next);
      if (ownerId) onLearnerRef.current(rememberLearnerAge(ownerId, learnerRef.current, band));
    },
    [ownerId, device.progressionStage],
  );

  const rememberAge = useCallback(
    (band: AgeBand) => {
      const next = { ageBand: band, progressionStage: device.progressionStage };
      writeDeviceLearning(next);
      setDevice(next);
    },
    [device.progressionStage],
  );

  return { ...aligned, setAgeBand, rememberAge };
}
