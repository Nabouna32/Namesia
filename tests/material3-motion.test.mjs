import test from "node:test";
import assert from "node:assert/strict";
import { motionSpecs, solveMotionSpring } from "../lib/material3-motion.mjs";

test("les six ressorts correspondent aux tokens AndroidX épinglés", () => {
  assert.deepEqual(motionSpecs, {
    defaultSpatial: { dampingRatio: 0.9, stiffness: 700, mass: 1 },
    fastSpatial: { dampingRatio: 0.9, stiffness: 1400, mass: 1 },
    slowSpatial: { dampingRatio: 0.9, stiffness: 300, mass: 1 },
    defaultEffects: { dampingRatio: 1, stiffness: 1600, mass: 1 },
    fastEffects: { dampingRatio: 1, stiffness: 3800, mass: 1 },
    slowEffects: { dampingRatio: 1, stiffness: 800, mass: 1 }
  });
  assert.ok(Object.isFrozen(motionSpecs));
  assert.ok(Object.values(motionSpecs).every(Object.isFrozen));
});

test("FastSpatial suit le ressort AndroidX sous-amorti", () => {
  const initial = solveMotionSpring(16, 24, 0, 0, motionSpecs.fastSpatial);
  assert.deepEqual(initial, { value: 16, velocity: 0 });

  const middle = solveMotionSpring(16, 24, 0, 0.05, motionSpecs.fastSpatial);
  assert.ok(middle.value > 16 && middle.value < 24);
  assert.ok(middle.velocity > 0);

  const settled = solveMotionSpring(16, 24, 0, 0.3, motionSpecs.fastSpatial);
  assert.ok(Math.abs(settled.value - 24) <= 0.01);
  assert.ok(Math.abs(settled.velocity) <= 0.625);
});

test("FastEffects suit le ressort critique sans dépassement", () => {
  const middle = solveMotionSpring(0, 1, 0, 0.05, motionSpecs.fastEffects);
  assert.ok(middle.value > 0 && middle.value < 1);
  assert.ok(middle.velocity > 0);

  const settled = solveMotionSpring(0, 1, 0, 0.3, motionSpecs.fastEffects);
  assert.ok(Math.abs(settled.value - 1) <= 0.01);
  assert.ok(Math.abs(settled.velocity) <= 0.625);
});

test("un changement de cible conserve la position et la vitesse courantes", () => {
  const interrupted = solveMotionSpring(16, 24, 0, 0.05, motionSpecs.fastSpatial);
  const resumed = solveMotionSpring(interrupted.value, 8, interrupted.velocity, 0, motionSpecs.fastSpatial);
  assert.equal(resumed.value, interrupted.value);
  assert.equal(resumed.velocity, interrupted.velocity);

  const next = solveMotionSpring(interrupted.value, 8, interrupted.velocity, 0.02, motionSpecs.fastSpatial);
  assert.notEqual(next.value, interrupted.value);
});

test("le solveur refuse les paramètres invalides sans valeur de secours", () => {
  assert.throws(
    () => solveMotionSpring(0, 1, 0, 0.1, { dampingRatio: 1.2, stiffness: 1400, mass: 1 }),
    RangeError
  );
});
