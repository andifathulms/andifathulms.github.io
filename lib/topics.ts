/**
 * Lab topics: what a project is about, across problem shapes. A lab project
 * has 1–2 (the first is its shelf on /lab); government systems have none.
 * The data lives in content/taxonomy.json (labels, one-line blurbs, and the
 * problem-shape descriptions for the home lab map) so scripts can read it
 * too. Pure and small: safe for client components.
 */
import taxonomy from '../content/taxonomy.json';
import type { ProblemShape } from './shapes';

export type TopicKey =
  | 'indonesia-in-data'
  | 'how-software-works'
  | 'money-work-daily-life'
  | 'culture-faith-language'
  | 'science-and-play';

export interface Topic {
  key: TopicKey;
  en: string;
  id: string;
  blurb: { en: string; id: string };
}

/** In shelf order. */
export const TOPICS = taxonomy.topics as Topic[];
export const TOPIC_KEYS: TopicKey[] = TOPICS.map((t) => t.key);
/** One line per problem shape, for the home lab map. */
export const SHAPE_DESC = taxonomy.shapeDesc as Record<ProblemShape, { en: string; id: string }>;

export function isTopicKey(value: string): value is TopicKey {
  return (TOPIC_KEYS as string[]).includes(value);
}

export function topicLabel(key: TopicKey, locale: string): string {
  const topic = TOPICS.find((t) => t.key === key)!;
  return locale === 'id' ? topic.id : topic.en;
}

export function topicBlurb(key: TopicKey, locale: string): string {
  const topic = TOPICS.find((t) => t.key === key)!;
  return locale === 'id' ? topic.blurb.id : topic.blurb.en;
}
