import type { Point } from '../types';

export function generateData(algo: string, noise: number, width: number, height: number): Point[] {
  const points: Point[] = [];
  const count = 30;

  switch (algo) {
    case 'linear-regression':
      const m = (Math.random() - 0.5) * 0.5;
      const b = height / 2;
      for (let i = 0; i < count; i++) {
        const x = Math.random() * width;
        const y = m * x + b + (Math.random() - 0.5) * noise * 2;
        points.push({ x, y });
      }
      break;

    case 'kmeans':
    case 'dbscan':
      const clusters = 3;
      for (let c = 0; c < clusters; c++) {
        const cx = Math.random() * (width - 200) + 100;
        const cy = Math.random() * (height - 200) + 100;
        for (let i = 0; i < count / clusters; i++) {
          points.push({
            x: cx + (Math.random() - 0.5) * noise * 3,
            y: cy + (Math.random() - 0.5) * noise * 3
          });
        }
      }
      break;

    case 'knn':
    case 'decision-tree':
      const centers = [
        { x: width * 0.3, y: height * 0.3, label: 0 },
        { x: width * 0.7, y: height * 0.7, label: 1 }
      ];
      centers.forEach(c => {
        for (let i = 0; i < count / 2; i++) {
          points.push({
            x: c.x + (Math.random() - 0.5) * noise * 4,
            y: c.y + (Math.random() - 0.5) * noise * 4,
            label: c.label
          });
        }
      });
      break;

    case 'multilinear-regression':
      for (let i = 0; i < count; i++) {
        const x = Math.random() * width;
        const z = Math.random() * 100;
        const y = 0.5 * x + 0.2 * z + (height/4) + (Math.random() - 0.5) * noise;
        points.push({ x, y, z } as any);
      }
      break;
  }

  return points;
}
