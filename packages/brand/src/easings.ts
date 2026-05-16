export const ENTRANCE = [0.16, 1, 0.3, 1] as const;
export const EXIT = [0.7, 0, 0.84, 0] as const;

export const SPRING_ARRIVE = Object.freeze({
  damping: 200,
  mass: 0.5,
  stiffness: 100,
} as const);
