import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

export class KMeans implements Algorithm {
  name = 'K-Means Clustering';
  description = 'Partitions points into K clusters where each point belongs to the cluster with the nearest mean (centroid).';

  get controls(): ControlDefinition[] {
    return [
      { id: 'k', label: 'Clusters (K)', type: 'slider', min: 1, max: 10, step: 1, default: 3 },
      { id: 'step', label: 'Step', type: 'slider', min: 0, max: 20, step: 1, default: 0 },
      { id: 'next', label: 'Next Step', type: 'button', default: null },
      { id: 'play', label: this.timer ? 'Pause' : 'Auto-Play', type: 'button', default: null }
    ];
  }

  params: Record<string, any> = {};
  private timer: any = null;

  onAction(actionId: string, params: Record<string, any>, onUpdate: () => void) {
    if (actionId === 'next') {
      this.stop();
      params.step = Math.min(20, (params.step || 0) + 1);
    } else if (actionId === 'play') {
      if (this.timer) {
        this.stop();
      } else {
        this.timer = setInterval(() => {
          if (params.step < 20) {
            params.step++;
            onUpdate();
          } else {
            this.stop();
            onUpdate();
          }
        }, 500);
      }
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  run(points: Point[], params: Record<string, any>, _width: number, _height: number): AlgorithmResult {
    const k = params.k || 3;
    const steps = params.step === undefined ? 0 : params.step;

    if (points.length < k) {
      return { metrics: { 'Status': `Need at least ${k} points` } };
    }

    let centroids: Point[] = points.slice(0, k).map(p => ({ x: p.x, y: p.y }));
    let assignments: number[] = new Array(points.length).fill(-1);

    for (let s = 0; s < steps; s++) {
      let changed = false;
      for (let i = 0; i < points.length; i++) {
        let minDist = Infinity;
        let bestCluster = -1;
        for (let j = 0; j < k; j++) {
          const d = Math.pow(points[i].x - centroids[j].x, 2) + Math.pow(points[i].y - centroids[j].y, 2);
          if (d < minDist) { minDist = d; bestCluster = j; }
        }
        if (assignments[i] !== bestCluster) { assignments[i] = bestCluster; changed = true; }
      }

      const newCentroids: any[] = Array.from({ length: k }, () => ({ x: 0, y: 0, count: 0 }));
      for (let i = 0; i < points.length; i++) {
        const cluster = assignments[i];
        if (cluster !== -1) {
          newCentroids[cluster].x += points[i].x;
          newCentroids[cluster].y += points[i].y;
          newCentroids[cluster].count++;
        }
      }

      for (let j = 0; j < k; j++) {
        if (newCentroids[j].count > 0) {
          centroids[j].x = newCentroids[j].x / newCentroids[j].count;
          centroids[j].y = newCentroids[j].y / newCentroids[j].count;
        }
      }
      if (!changed) break;
    }

    if (steps === 0) {
      for (let i = 0; i < points.length; i++) {
        let minDist = Infinity;
        let bestCluster = -1;
        for (let j = 0; j < k; j++) {
          const d = Math.pow(points[i].x - centroids[j].x, 2) + Math.pow(points[i].y - centroids[j].y, 2);
          if (d < minDist) { minDist = d; bestCluster = j; }
        }
        assignments[i] = bestCluster;
      }
    }

    let wcss = 0;
    for (let i = 0; i < points.length; i++) {
      const c = centroids[assignments[i]];
      if (c) wcss += Math.pow(points[i].x - c.x, 2) + Math.pow(points[i].y - c.y, 2);
    }

    return {
      metrics: { 'Step': steps, 'WCSS': Math.round(wcss).toLocaleString() },
      data: { centroids, assignments }
    };
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    if (!result.data) {
      for (const p of points) {
        ctx.beginPath(); ctx.fillStyle = '#333'; ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    const { centroids, assignments } = result.data;
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

    for (let j = 0; j < centroids.length; j++) {
      const c = centroids[j];
      ctx.beginPath();
      ctx.fillStyle = colors[j % colors.length];
      ctx.globalAlpha = 0.3;
      ctx.arc(c.x, c.y, 15, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.globalAlpha = 1.0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors[j % colors.length];
      ctx.strokeRect(c.x - 6, c.y - 6, 12, 12);
    }

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const cluster = assignments[i];
      ctx.beginPath();
      ctx.fillStyle = cluster === -1 ? '#333' : colors[cluster % colors.length];
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      if (cluster !== -1) {
        ctx.beginPath();
        ctx.strokeStyle = colors[cluster % colors.length];
        ctx.globalAlpha = 0.2;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(centroids[cluster].x, centroids[cluster].y);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }
    }
    ctx.restore();
  }
}
