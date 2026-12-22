/**
 * Mathematically pure 2:1 isometric projection helper.
 * Origin (0, 0, 0) is the inner back floor corner where left wall, right wall, and floor meet.
 * - u: runs forward-left along the left wall (0..11)
 * - v: runs forward-right along the right wall (0..11)
 * - z: runs straight up (0..7.4)
 */
export const ROOM_OX = 550;
export const ROOM_OY = 264;
export const ISO_UX = -31;
export const ISO_UY = 15.5;
export const ISO_VX = 31;
export const ISO_VY = 15.5;
export const ISO_Z = -27;

export interface Point2D {
  x: number;
  y: number;
}

export function iso(u: number, v: number, z = 0): Point2D {
  return {
    x: Number((ROOM_OX + u * ISO_UX + v * ISO_VX).toFixed(1)),
    y: Number((ROOM_OY + u * ISO_UY + v * ISO_VY + z * ISO_Z).toFixed(1)),
  };
}

export function pts(points: Point2D[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export function isoBox(
  u0: number,
  v0: number,
  z0: number,
  du: number,
  dv: number,
  dz: number
) {
  const u1 = u0 + du;
  const v1 = v0 + dv;
  const z1 = z0 + dz;
  return {
    top: pts([iso(u0, v0, z1), iso(u1, v0, z1), iso(u1, v1, z1), iso(u0, v1, z1)]),
    left: pts([iso(u1, v0, z1), iso(u1, v1, z1), iso(u1, v1, z0), iso(u1, v0, z0)]), // front-left face (u = u1)
    right: pts([iso(u0, v1, z1), iso(u1, v1, z1), iso(u1, v1, z0), iso(u0, v1, z0)]), // front-right face (v = v1)
    backLeft: pts([iso(u0, v0, z1), iso(u1, v0, z1), iso(u1, v0, z0), iso(u0, v0, z0)]),
    backRight: pts([iso(u0, v0, z1), iso(u0, v1, z1), iso(u0, v1, z0), iso(u0, v0, z0)]),
  };
}

export function isoQuadOnLeftWall(u0: number, u1: number, z0: number, z1: number, vOffset = 0): string {
  return pts([
    iso(u0, vOffset, z1),
    iso(u1, vOffset, z1),
    iso(u1, vOffset, z0),
    iso(u0, vOffset, z0),
  ]);
}

export function isoQuadOnRightWall(v0: number, v1: number, z0: number, z1: number, uOffset = 0): string {
  return pts([
    iso(uOffset, v0, z1),
    iso(uOffset, v1, z1),
    iso(uOffset, v1, z0),
    iso(uOffset, v0, z0),
  ]);
}

export function isoFloorQuad(u0: number, u1: number, v0: number, v1: number, z = 0): string {
  return pts([
    iso(u0, v0, z),
    iso(u1, v0, z),
    iso(u1, v1, z),
    iso(u0, v1, z),
  ]);
}
