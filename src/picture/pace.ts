// Pictures to a verdict, and good ones in a row before a step up.
const window = 45, good = 1200
const lowest = .75

// Trades sharpness for smoothness, a step at a time. Each way up is tried once. If the device falls behind there again,
// it stays below. If the lowest density is just as slow, pixels are not the reason, and the sharp picture comes back.
export function pace() {
  let share = 1, limit = 1, raised = false, over = false
  let frames = 0, late = 0, sum = 0, fine = 0, slow = false
  // Where a slow stretch began, and how long its first pictures took.
  let start = 1, first = 0
  function rest() {
    // The next pictures may be slow for another reason, such as a new size.
    frames = -10
    late = sum = 0
    slow = false
  }
  rest()
  return {
    /** What is left of the full density. */
    get share() {
      return share
    },
    rest,
    /** Counts a picture that came `dt` after the last one. Changes only when `steady`, and tells if it did. */
    took(dt: number, steady: boolean, full: number) {
      if (over) return false
      if (++frames > 0) {
        sum += dt
        if (dt > .025) late++
      }
      if (frames === window) {
        slow = late > window / 4
        fine = late > 1 ? 0 : fine + frames
        if (!slow) first = 0
        else if (!first) {
          first = sum
          start = share
        }
        const bottom = share * full <= lowest
        const helped = share === start || sum < first * .85
        frames = late = sum = 0
        if (slow && bottom) {
          slow = false
          if (helped) return false
          over = true
          share = start
          return true
        }
      }
      if (!steady) return false
      if (slow) {
        share = Math.max(lowest / full, share * .75)
        if (raised) limit = share
        raised = false
      } else if (fine >= good && share < limit) {
        share = Math.min(limit, share / .75)
        raised = true
      } else return false
      fine = 0
      rest()
      return true
    },
  }
}
