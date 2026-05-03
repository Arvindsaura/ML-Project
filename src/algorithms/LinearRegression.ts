import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

export class LinearRegression implements Algorithm {
  name = 'Linear Regression';
  description = 'Finds the best-fit line through a set of points by minimizing the sum of squared residuals.';
  
  controls: ControlDefinition[] = [
    { id: 'lr', label: 'Learning Rate', type: 'slider', min: 0.001, max: 0.1, step: 0.001, default: 0.05 },
    { id: 'iterations', label: 'Iterations', type: 'slider', min: 10, max: 5000, step: 10, default: 1000 }
  ];

  params: Record<string, any> = {};

  run(points: Point[], params: Record<string, any>, width: number, height: number): AlgorithmResult {
    if (points.length < 2) {
      return { metrics: { 'Status': 'Need at least 2 points' } };
    }

    // To prevent NaN/Divergence, we NORMALIZE the coordinates to [0, 1] range for SGD
    const nPoints = points.map(p => ({
      x: p.x / width,
      y: p.y / height
    }));

    let m = 0;
    let c = 0.5;
    const lr = params.lr || 0.05;
    const iterations = params.iterations || 1000;

    for (let i = 0; i < iterations; i++) {
      let dm = 0;
      let dc = 0;
      for (const p of nPoints) {
        const error = p.y - (m * p.x + c);
        dm += -2 * p.x * error;
        dc += -2 * error;
      }
      m -= (dm / nPoints.length) * lr;
      c -= (dc / nPoints.length) * lr;

      if (isNaN(m) || isNaN(c)) {
        return { metrics: { 'Status': 'Error: Model Diverged (Lower LR)' } };
      }
    }

    // Denormalize for the equation display and line rendering
    // Normalized: yn = m * xn + c
    // y/H = m * (x/W) + c  => y = (m*H/W) * x + (c*H)
    const finalM = m * (height / width);
    const finalC = c * height;

    // Calculate MSE in pixel space
    let totalError = 0;
    for (const p of points) {
      const pred = finalM * p.x + finalC;
      totalError += Math.pow(p.y - pred, 2);
    }
    const mse = totalError / points.length;

    return {
      metrics: {
        'Equation': `y = ${finalM.toFixed(2)}x + ${finalC.toFixed(0)}`,
        'MSE': mse.toFixed(0)
      },
      data: { m: finalM, c: finalC }
    };
  }

  getPointInfo(p: Point, result: AlgorithmResult): string {
    if (!result.data) return '';
    const { m, c } = result.data;
    const prediction = m * p.x + c;
    const error = p.y - prediction;
    return `Pred Y: ${Math.round(prediction)}, Error: ${error.toFixed(1)}`;
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    for (const p of points) {
      ctx.beginPath();
      ctx.fillStyle = '#333';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!result.data) {
      ctx.restore();
      return;
    }

    const { m, c } = result.data;

    ctx.beginPath();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    
    const x1 = 0;
    const y1 = m * x1 + c;
    const x2 = width;
    const y2 = m * x2 + c;

    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }
}
