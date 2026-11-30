export type MotionSpringSpec = Readonly<{
  dampingRatio: number;
  stiffness: number;
  mass: number;
}>;

export const motionSpecs: Readonly<{
  defaultSpatial: MotionSpringSpec;
  fastSpatial: MotionSpringSpec;
  slowSpatial: MotionSpringSpec;
  defaultEffects: MotionSpringSpec;
  fastEffects: MotionSpringSpec;
  slowEffects: MotionSpringSpec;
}>;

export function solveMotionSpring(
  startValue: number,
  targetValue: number,
  startVelocity: number,
  elapsedSeconds: number,
  spec: MotionSpringSpec
): { value: number; velocity: number };
