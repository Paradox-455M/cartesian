/** A random question, preferring ones not interviewed yet. */
export function pickQuestion<T extends { slug: string }>(
  questions: T[],
  done: string[],
  random = Math.random,
) {
  const fresh = questions.filter((q) => !done.includes(q.slug));
  const pool = fresh.length ? fresh : questions;
  return pool[Math.floor(random() * pool.length)];
}
