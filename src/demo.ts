import type { Exercise } from './logic';

export const DEMO_NAME = 'Demo Full Body';

export function demoMenu(): Exercise[] {
  return [
    { id: 'demo-1', name: 'Barbell Squat', sets: 4, target: '6–8 reps', restSeconds: 120 },
    { id: 'demo-2', name: 'Bench Press', sets: 3, target: '8–10 reps', restSeconds: 90 },
    { id: 'demo-3', name: 'Seated Row', sets: 3, target: '10–12 reps', restSeconds: 60 },
  ];
}
