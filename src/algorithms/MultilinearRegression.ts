import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

export class MultilinearRegression implements Algorithm {
  name = 'Multilinear Regression';
  description = 'Predicts a target variable based on multiple input features. Visualized here as X and Size (Z) predicting Y.';

  controls: ControlDefinition[] = [
    { id: 'lr', label: 'Learning Rate', type: 'slider', min: 0.001, max: 0.1, step: 0.001, default: 0.05 },
    { id: 'iterations', label: 'Iterations', type: 'slider', min: 10, max: 5000, step: 10, default: 1000 }
  ];

  params: Record<string, any> = {};

  run(points: Point[], params: Record<string, any>, width: number, height: number): AlgorithmResult {
    if (points.length < 3) {
      return { metrics: { 'Status': 'Need at least 3 points' } };
    }

    // Normalize coordinates to [0, 1] for stability
    const nPoints = points.map(p => ({
      x: p.x / width,
      z: ((p as any).z || 50) / 100, // z is 0-100
      y: p.y / height
    }));

    let w1 = 0;
    let w2 = 0;
    let b = 0.5;
    const lr = params.lr || 0.05;
    const iterations = params.iterations || 1000;

    for (let i = 0; i < iterations; i++) {
      let dw1 = 0;
      let dw2 = 0;
      let db = 0;
      for (const p of nPoints) {
        const pred = w1 * p.x + w2 * p.z + b;
        const error = p.y - pred;
        dw1 += -2 * p.x * error;
        dw2 += -2 * p.z * error;
        db += -2 * error;
      }
      w1 -= (dw1 / nPoints.length) * lr;
      w2 -= (dw2 / nPoints.length) * lr;
      b -= (db / nPoints.length) * lr;

      if (isNaN(w1) || isNaN(w2) || isNaN(b)) {
        return { metrics: { 'Status': 'Error: Diverged' } };
      }
    }

    // Denormalize: y = (w1*H/W)*x + (w2*H/100)*z + (b*H)
    const finalW1 = w1 * (height / width);
    const finalW2 = w2 * (height / 100);
    const finalB = b * height;

    return {
      metrics: {
        'Equation': `y = ${finalW1.toFixed(2)}x + ${finalW2.toFixed(2)}z + ${finalB.toFixed(0)}`
      },
      data: { w1: finalW1, w2: finalW2, b: finalB }
    };
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    if (result.data) {
      const { w1, w2, b } = result.data;
      
      ctx.beginPath();
      ctx.strokeStyle = '#3b82f6';
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 1;
      for (let z = 0; z <= 100; z += 25) {
        ctx.moveTo(0, w1 * 0 + w2 * z + b);
        ctx.lineTo(width, w1 * width + w2 * z + b);
      }
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    for (const p of points) {
      const z = (p as any).z || 50;
      ctx.beginPath();
      ctx.fillStyle = '#333';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 4 + z/10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
