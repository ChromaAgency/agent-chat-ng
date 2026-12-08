import { ActivatedRoute } from '@angular/router';

export function getAgentIdFromRoute(route: ActivatedRoute): number | null {
  let current: ActivatedRoute | null = route;
  while (current) {
    const id = current.snapshot.paramMap.get('id');
    if (id) {
      const parsed = Number(id);
      return Number.isFinite(parsed) ? parsed : null;
    }
    current = current.parent;
  }

  return null;
}
