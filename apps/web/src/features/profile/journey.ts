import type { PathTopic } from "../../api";
import { introTopicIds, type Learner } from "./profile";

// The map and the next-station button must agree. Keep completed work and
// lesson order inside each topic, only promote a child's actual preferences.
export function journeyTopics(topics: PathTopic[], learner?: Learner) {
  if (!learner) return topics;
  const priority = new Set(introTopicIds(learner));
  const first = [...priority].flatMap(id => topics.filter(topic => topic.id === id));
  return [...first, ...topics.filter(topic => !priority.has(topic.id))];
}

export function practiceSize(learner?: Learner) {
  return learner?.age === "6–7" ? 5 : learner?.age === "8–9" ? 8 : 12;
}

export function dayKey() {
  return new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
}
