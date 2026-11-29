/**
 * One rendered bucket of a grade distribution: either a single grade, or an open-ended group of
 * grades merged so the chart fits the available width (issue #299).
 */
export interface GradeBucketGroup<T> {
  label: string;
  /** The original buckets merged into this rendered bucket, in difficulty order */
  members: T[];
  total: number;
}

/**
 * Groups a grade distribution (sorted by difficulty) so a chart fits into the available width
 * without scrolling (issue #299). When the buckets fit (up to `maxBuckets`), each grade is shown
 * on its own. Otherwise, the window of `maxBuckets - 2` consecutive grades containing the most
 * climbs is shown grade by grade, and everything below and above the window is merged into two
 * open-ended buckets labelled after their extreme grade (`<5.8` / `>5.13`).
 *
 * Empty buckets are kept in the middle of the chart — jumping from 5.9 straight to 5.12 would be
 * unintuitive — but trimmed from the sides, where they carry no information.
 */
export function bucketizeGradeDistribution<T extends { grade: string; total: number }>(
  buckets: T[],
  maxBuckets: number,
): GradeBucketGroup<T>[] {
  let start = 0;
  let end = buckets.length;
  while (start < end && buckets[start]!.total === 0) start++;
  while (end > start && buckets[end - 1]!.total === 0) end--;
  const kept = buckets.slice(start, end);
  if (kept.length === 0) return [];

  // At least 3: one grade shown on its own plus the two open-ended buckets
  const limit = Math.max(3, maxBuckets);
  if (kept.length <= limit) {
    return kept.map((b) => ({ label: b.grade, members: [b], total: b.total }));
  }

  const singles = limit - 2;
  // Sliding window of `singles` consecutive grades containing the most climbs
  let bestStart = 0;
  let bestSum = -1;
  let sum = 0;
  for (let i = 0; i < kept.length; i++) {
    sum += kept[i]!.total;
    if (i >= singles) sum -= kept[i - singles]!.total;
    if (i >= singles - 1 && sum > bestSum) {
      bestSum = sum;
      bestStart = i - singles + 1;
    }
  }

  const groups: GradeBucketGroup<T>[] = [];
  const lower = kept.slice(0, bestStart);
  if (lower.length > 0) {
    groups.push({
      label: `<${lower[lower.length - 1]!.grade}`,
      members: lower,
      total: lower.reduce((sum, b) => sum + b.total, 0),
    });
  }
  for (const bucket of kept.slice(bestStart, bestStart + singles)) {
    groups.push({ label: bucket.grade, members: [bucket], total: bucket.total });
  }
  const upper = kept.slice(bestStart + singles);
  if (upper.length > 0) {
    groups.push({
      label: `>${upper[0]!.grade}`,
      members: upper,
      total: upper.reduce((sum, b) => sum + b.total, 0),
    });
  }
  return groups;
}
