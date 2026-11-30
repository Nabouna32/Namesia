export const motionSpecs = Object.freeze({
  defaultSpatial: Object.freeze({ dampingRatio: 0.9, stiffness: 700, mass: 1 }),
  fastSpatial: Object.freeze({ dampingRatio: 0.9, stiffness: 1400, mass: 1 }),
  slowSpatial: Object.freeze({ dampingRatio: 0.9, stiffness: 300, mass: 1 }),
  defaultEffects: Object.freeze({ dampingRatio: 1, stiffness: 1600, mass: 1 }),
  fastEffects: Object.freeze({ dampingRatio: 1, stiffness: 3800, mass: 1 }),
  slowEffects: Object.freeze({ dampingRatio: 1, stiffness: 800, mass: 1 })
});

export function solveMotionSpring(startValue, targetValue, startVelocity, elapsedSeconds, spec) {
  if (
    !Number.isFinite(startValue) ||
    !Number.isFinite(targetValue) ||
    !Number.isFinite(startVelocity) ||
    !Number.isFinite(elapsedSeconds) ||
    elapsedSeconds < 0 ||
    !Number.isFinite(spec.dampingRatio) ||
    spec.dampingRatio <= 0 ||
    spec.dampingRatio > 1 ||
    !Number.isFinite(spec.stiffness) ||
    spec.stiffness <= 0 ||
    !Number.isFinite(spec.mass) ||
    spec.mass <= 0
  ) {
    throw new RangeError("Paramètres de ressort Material 3 invalides.");
  }

  const naturalFrequency = Math.sqrt(spec.stiffness / spec.mass);
  const displacement = startValue - targetValue;
  const dampingRatio = spec.dampingRatio;
  const decay = Math.exp(-dampingRatio * naturalFrequency * elapsedSeconds);

  if (dampingRatio === 1) {
    const coefficient = startVelocity + naturalFrequency * displacement;
    const value = targetValue + decay * (displacement + coefficient * elapsedSeconds);
    const velocity = decay * (startVelocity - naturalFrequency * coefficient * elapsedSeconds);
    return { value, velocity };
  }

  const dampedFrequency = naturalFrequency * Math.sqrt(1 - dampingRatio * dampingRatio);
  const coefficient = (startVelocity + dampingRatio * naturalFrequency * displacement) / dampedFrequency;
  const angle = dampedFrequency * elapsedSeconds;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const base = displacement * cosine + coefficient * sine;
  const value = targetValue + decay * base;
  const velocity = decay * (
    -dampingRatio * naturalFrequency * base -
    displacement * dampedFrequency * sine +
    coefficient * dampedFrequency * cosine
  );

  return { value, velocity };
}
