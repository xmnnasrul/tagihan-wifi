export interface OwnerScope {
  ownerId: unknown;
  isSuperadmin: boolean;
}

export function getOwnerFilter(scope: OwnerScope): Record<string, unknown> {
  return scope.isSuperadmin ? {} : { ownerId: scope.ownerId };
}
