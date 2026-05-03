import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

export class KNN implements Algorithm {
  name = 'K-Nearest Neighbors';
  description = 'Classifies a new point based on the majority class of its K nearest neighbors.';

  controls: ControlDefinition[] = [
    { id: 'k', label: 'Neighbors (K)', type: 'slider', min: 1, max: 15, step: 1, default: 3 },
    { id: 'metric', label: 'Distance Metric', type: 'select', options: [
      { label: 'Euclidean', value: 'euclidean' },
      { label: 'Manhattan', value: 'manhattan' }
    ], default: 'euclidean' }
  ];

  params: Record<string, any> = {};

  run(points: Point[], params: Record<string, any>, _width: number, _height: number): AlgorithmResult {
    const k = params.k || 3;
    const metric = params.metric || 'euclidean';

    if (points.length < k + 1) {
      return { metrics: { 'Status': `Add at least ${k + 1} points` } };
    }

    const queryPoint = points[points.length - 1];
    const trainPoints = points.slice(0, -1);

    const distances = trainPoints.map((p) => {
      let dist = 0;
      if (metric === 'euclidean') {
        dist = Math.sqrt(Math.pow(p.x - queryPoint.x, 2) + Math.pow(p.y - queryPoint.y, 2));
      } else {
        dist = Math.abs(p.x - queryPoint.x) + Math.abs(p.y - queryPoint.y);
      }
      return { dist, label: p.label || 0, point: p };
    });

    distances.sort((a, b) => a.dist - b.dist);
    const neighbors = distances.slice(0, k);

    const votes: Record<number, number> = {};
    neighbors.forEach(n => {
      votes[n.label] = (votes[n.label] || 0) + 1;
    });

    let winningLabel = -1;
    let maxVotes = -1;
    for (const label in votes) {
      if (votes[label] > maxVotes) {
        maxVotes = votes[label];
        winningLabel = parseInt(label);
      }
    }

    return {
      metrics: {
        'Prediction': winningLabel === 0 ? 'Blue' : 'Red',
        'K': k
      },
      data: { neighbors, queryPoint, winningLabel }
    };
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    const colors = ['#3b82f6', '#ef4444', '#10b981'];

    for (let i = 0; i < points.length - 1; i++) {
      const p = points[i];
      ctx.beginPath();
      ctx.fillStyle = colors[(p.label || 0) % colors.length];
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!result.data) {
      if (points.length > 0) {
        const p = points[points.length - 1];
        ctx.beginPath(); ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const { neighbors, queryPoint, winningLabel } = result.data;

    for (const n of neighbors) {
      ctx.beginPath();
      ctx.strokeStyle = colors[(n.label || 0) % colors.length];
      ctx.setLineDash([5, 5]);
      ctx.globalAlpha = 0.5;
      ctx.moveTo(queryPoint.x, queryPoint.y);
      ctx.lineTo(n.point.x, n.point.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1.0;
    }

    ctx.beginPath();
    ctx.fillStyle = colors[winningLabel % colors.length];
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000';
    ctx.arc(queryPoint.x, queryPoint.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.restore();
  }
}
